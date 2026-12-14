import mongoose from "mongoose";
import {Router} from "express";
import {z} from "zod";
import {AuditEvent,DocumentRecord,ReviewCase,Shipment,ShipmentMilestone} from "../models/index.js";
import {allow,authenticate} from "../middleware/auth.js";

export const intelligenceRouter=Router();
intelligenceRouter.use(authenticate);
const tenant=(req:any)=>({organizationId:req.organizationId});
async function recordAudit(session:mongoose.ClientSession,req:any,action:string,type:string,id:string,metadata={}){await AuditEvent.create([{organizationId:req.organizationId,actorId:req.userId,action,resourceType:type,resourceId:id,metadata}],{session});}
async function advanceShipmentRevision(session:mongoose.ClientSession,shipment:any){const revision=shipment.workflowRevision??0;const revisionFilter=revision===0?{$or:[{workflowRevision:0},{workflowRevision:{$exists:false}}]}:{workflowRevision:revision};const result=await Shipment.updateOne({_id:shipment._id,organizationId:shipment.organizationId,status:{$nin:["closed","cancelled"]},...revisionFilter},{$inc:{workflowRevision:1}},{session});return result.modifiedCount===1;}

export function shipmentStatusAuditMetadata(from:string,to:string,note:string){return {from,to,note};}

intelligenceRouter.get("/analytics/overview",async(req,res,next)=>{try{
 const now=new Date();
 const from=req.query.from?new Date(String(req.query.from)):new Date(now.getTime()-30*24*60*60*1000);
 const to=req.query.to?new Date(String(req.query.to)):now;
 if(!Number.isFinite(from.getTime())||!Number.isFinite(to.getTime())||from>=to||to.getTime()-from.getTime()>90*24*60*60*1000)return res.status(422).json({error:{code:"INVALID_DATE_RANGE",message:"Use a valid date range no longer than 90 days"}});
 const window={createdAt:{$gte:from,$lt:to}};
 const scope=tenant(req);
 const [shipmentsByStatus,shipmentsByDirection,documentsByStatus,reviewsByStatus,milestonesByStatus,delayedMilestones,openReviews]=await Promise.all([
  Shipment.aggregate([{$match:{...scope,...window}},{$group:{_id:"$status",count:{$sum:1}}},{$sort:{_id:1}}]),
  Shipment.aggregate([{$match:{...scope,...window}},{$group:{_id:"$direction",count:{$sum:1}}},{$sort:{_id:1}}]),
  DocumentRecord.aggregate([{$match:{...scope,...window}},{$group:{_id:"$status",count:{$sum:1}}},{$sort:{_id:1}}]),
  ReviewCase.aggregate([{$match:{...scope,...window}},{$group:{_id:"$status",count:{$sum:1}}},{$sort:{_id:1}}]),
  ShipmentMilestone.aggregate([{$match:{...scope,...window}},{$group:{_id:"$status",count:{$sum:1}}},{$sort:{_id:1}}]),
  ShipmentMilestone.countDocuments({...scope,status:"delayed"}),
  ReviewCase.countDocuments({...scope,status:{$in:["open","in_review","escalated"]}})
 ]);
 res.json({window:{from:from.toISOString(),to:to.toISOString()},shipmentsByStatus,shipmentsByDirection,documentsByStatus,reviewsByStatus,milestonesByStatus,delayedMilestones,openReviews});
 }catch(e){next(e);}});

intelligenceRouter.get("/shipments/:id/timeline",async(req,res,next)=>{try{
 const shipment=await Shipment.findOne({_id:String(req.params.id),...tenant(req)}).lean();
 if(!shipment)return res.status(404).json({error:{code:"SHIPMENT_NOT_FOUND",message:"Shipment not found"}});
 const [milestones,documents,reviews]=await Promise.all([
  ShipmentMilestone.find({shipmentId:shipment._id,...tenant(req)}).sort({createdAt:1}).lean(),
  DocumentRecord.find({shipmentId:shipment._id,...tenant(req)}).sort({createdAt:1}).lean(),
  ReviewCase.find({shipmentId:shipment._id,...tenant(req)}).sort({createdAt:1}).lean()
 ]);
 res.json({shipment,milestones,documents,reviews});
 }catch(e){next(e);}});

intelligenceRouter.patch("/shipments/:id/status",allow("owner","admin","trade_manager","operator"),async(req,res,next)=>{let session:mongoose.ClientSession|undefined;try{
 const body=z.object({status:z.enum(["draft","planned","in_transit","arrived","closed","cancelled"]),note:z.string().trim().min(3).max(500)}).parse(req.body);
 session=await mongoose.startSession();let failure:"missing"|"transition"|"closeout"|"conflict"|null=null;let result:any;
 await session.withTransaction(async()=>{failure=null;result=undefined;
  const shipment=await Shipment.findOne({_id:String(req.params.id),...tenant(req)}).session(session!);
  if(!shipment){failure="missing";return;}
  const transitions:Record<string,string[]>={draft:["planned","cancelled"],planned:["in_transit","cancelled"],in_transit:["arrived"],arrived:["closed"],closed:[],cancelled:[]};
  if(!transitions[shipment.status]?.includes(body.status)){failure="transition";return;}
  if(body.status==="closed"){
   const [milestones,documents,reviews]=await Promise.all([
    ShipmentMilestone.countDocuments({shipmentId:shipment._id,...tenant(req),status:{$ne:"completed"}}).session(session!),
    DocumentRecord.countDocuments({shipmentId:shipment._id,...tenant(req),status:{$ne:"accepted"}}).session(session!),
    ReviewCase.countDocuments({shipmentId:shipment._id,...tenant(req),status:{$nin:["cleared","rejected"]}}).session(session!)
   ]);
   if(milestones||documents||reviews){failure="closeout";return;}
  }
  const previousStatus=shipment.status;
  const revision=shipment.workflowRevision??0;
  const revisionFilter=revision===0?{$or:[{workflowRevision:0},{workflowRevision:{$exists:false}}]}:{workflowRevision:revision};
  const updated=await Shipment.findOneAndUpdate({_id:shipment._id,...tenant(req),status:previousStatus,...revisionFilter},{$set:{status:body.status},$inc:{workflowRevision:1}},{new:true,runValidators:true,session:session!});
  if(!updated){failure="conflict";return;}
  await recordAudit(session!,req,"shipment.status_changed","shipment",String(shipment._id),shipmentStatusAuditMetadata(previousStatus,body.status,body.note));
  result=updated;
 });
 if(failure==="missing")return res.status(404).json({error:{code:"SHIPMENT_NOT_FOUND",message:"Shipment not found"}});
 if(failure==="transition")return res.status(409).json({error:{code:"INVALID_SHIPMENT_TRANSITION",message:"Shipment status transition is not allowed"}});
 if(failure==="closeout")return res.status(409).json({error:{code:"SHIPMENT_CLOSEOUT_BLOCKED",message:"Complete all milestones, accept all referenced documents and resolve all review cases before closeout"}});
 if(failure==="conflict")return res.status(409).json({error:{code:"SHIPMENT_WORKFLOW_CONFLICT",message:"Shipment changed during this operation; reload and retry"}});
 res.json({shipment:result});
 }catch(e){next(e);}finally{await session?.endSession();}});
intelligenceRouter.patch("/shipments/:id/milestones/:milestoneId",allow("owner","admin","trade_manager","operator"),async(req,res,next)=>{let session:mongoose.ClientSession|undefined;try{
 const body=z.object({status:z.enum(["pending","in_progress","completed","delayed"]),notes:z.string().trim().min(3).max(1200)}).parse(req.body);
 session=await mongoose.startSession();let failure:"shipment_missing"|"milestone_missing"|"transition"|"conflict"|null=null;let result:any;
 await session.withTransaction(async()=>{failure=null;result=undefined;
  const shipment=await Shipment.findOne({_id:String(req.params.id),...tenant(req)}).session(session!);
  if(!shipment){failure="shipment_missing";return;}
  const item=await ShipmentMilestone.findOne({_id:String(req.params.milestoneId),shipmentId:shipment._id,...tenant(req)}).session(session!);
  if(!item){failure="milestone_missing";return;}
  const transitions:Record<string,string[]>={pending:["in_progress","delayed"],in_progress:["completed","delayed"],delayed:["in_progress"],completed:[]};
  if(!transitions[item.status]?.includes(body.status)){failure="transition";return;}
  if(!await advanceShipmentRevision(session!,shipment)){failure="conflict";return;}
  const updated=await ShipmentMilestone.findOneAndUpdate({_id:item._id,shipmentId:shipment._id,...tenant(req),status:item.status},{$set:{status:body.status,notes:body.notes,completedAt:body.status==="completed"?new Date():null}},{new:true,runValidators:true,session:session!});
  if(!updated){failure="conflict";return;}
  await recordAudit(session!,req,"shipment_milestone.status_changed","shipment_milestone",String(item._id),{from:item.status,to:body.status});
  result=updated;
 });
 if(failure==="shipment_missing")return res.status(404).json({error:{code:"SHIPMENT_NOT_FOUND",message:"Shipment not found"}});
 if(failure==="milestone_missing")return res.status(404).json({error:{code:"MILESTONE_NOT_FOUND",message:"Shipment milestone not found"}});
 if(failure==="transition")return res.status(409).json({error:{code:"INVALID_MILESTONE_TRANSITION",message:"Milestone status transition is not allowed"}});
 if(failure==="conflict")return res.status(409).json({error:{code:"SHIPMENT_WORKFLOW_CONFLICT",message:"Shipment changed during this operation; reload and retry"}});
 res.json({milestone:result});
 }catch(e){next(e);}finally{await session?.endSession();}});
intelligenceRouter.patch("/shipments/:id/documents/:documentId/review",allow("owner","admin","reviewer"),async(req,res,next)=>{let session:mongoose.ClientSession|undefined;try{
 const body=z.object({status:z.enum(["under_review","accepted","rejected"]),reviewNote:z.string().trim().min(3).max(1200)}).parse(req.body);
 session=await mongoose.startSession();let failure:"shipment_missing"|"document_missing"|"transition"|"conflict"|null=null;let result:any;
 await session.withTransaction(async()=>{failure=null;result=undefined;
  const shipment=await Shipment.findOne({_id:String(req.params.id),...tenant(req)}).session(session!);
  if(!shipment){failure="shipment_missing";return;}
  const item=await DocumentRecord.findOne({_id:String(req.params.documentId),shipmentId:shipment._id,...tenant(req)}).session(session!);
  if(!item){failure="document_missing";return;}
  const transitions:Record<string,string[]>={referenced:["under_review"],under_review:["accepted","rejected"],rejected:["under_review"],accepted:[]};
  if(!transitions[item.status]?.includes(body.status)){failure="transition";return;}
  if(!await advanceShipmentRevision(session!,shipment)){failure="conflict";return;}
  const updated=await DocumentRecord.findOneAndUpdate({_id:item._id,shipmentId:shipment._id,...tenant(req),status:item.status},{$set:{status:body.status,reviewNote:body.reviewNote,reviewedBy:req.userId,reviewedAt:new Date()}},{new:true,runValidators:true,session:session!});
  if(!updated){failure="conflict";return;}
  await recordAudit(session!,req,"shipment_document.reviewed","document_record",String(item._id),{from:item.status,to:body.status});
  result=updated;
 });
 if(failure==="shipment_missing")return res.status(404).json({error:{code:"SHIPMENT_NOT_FOUND",message:"Shipment not found"}});
 if(failure==="document_missing")return res.status(404).json({error:{code:"DOCUMENT_NOT_FOUND",message:"Shipment document not found"}});
 if(failure==="transition")return res.status(409).json({error:{code:"INVALID_DOCUMENT_TRANSITION",message:"Document review transition is not allowed"}});
 if(failure==="conflict")return res.status(409).json({error:{code:"SHIPMENT_WORKFLOW_CONFLICT",message:"Shipment changed during this operation; reload and retry"}});
 res.json({document:result});
 }catch(e){next(e);}finally{await session?.endSession();}});
intelligenceRouter.get("/shipments/:id/readiness",async(req,res,next)=>{try{
 const shipment=await Shipment.findOne({_id:String(req.params.id),...tenant(req)}).lean();
 if(!shipment)return res.status(404).json({error:{code:"SHIPMENT_NOT_FOUND",message:"Shipment not found"}});
 const [totalMilestones,completedMilestones,delayedMilestones,totalDocuments,acceptedDocuments,openReviews]=await Promise.all([
  ShipmentMilestone.countDocuments({shipmentId:shipment._id,...tenant(req)}),
  ShipmentMilestone.countDocuments({shipmentId:shipment._id,...tenant(req),status:"completed"}),
  ShipmentMilestone.countDocuments({shipmentId:shipment._id,...tenant(req),status:"delayed"}),
  DocumentRecord.countDocuments({shipmentId:shipment._id,...tenant(req)}),
  DocumentRecord.countDocuments({shipmentId:shipment._id,...tenant(req),status:"accepted"}),
  ReviewCase.countDocuments({shipmentId:shipment._id,...tenant(req),status:{$nin:["cleared","rejected"]}})
 ]);
 res.json({shipmentId:String(shipment._id),status:shipment.status,milestones:{total:totalMilestones,completed:completedMilestones,delayed:delayedMilestones},documents:{total:totalDocuments,accepted:acceptedDocuments},unresolvedReviews:openReviews,operationalCloseoutEligible:shipment.status==="arrived"&&completedMilestones===totalMilestones&&acceptedDocuments===totalDocuments&&openReviews===0});
 }catch(e){next(e);}});

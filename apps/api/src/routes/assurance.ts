import{Router}from"express";import{z}from"zod";import{AuditEvent,DocumentRecord,ReviewCase,Shipment,ShipmentMilestone,TradeParty}from"../models/index.js";import{authenticate,allow}from"../middleware/auth.js";
export const assuranceRouter=Router();assuranceRouter.use(authenticate);const tenant=(req:any)=>({organizationId:req.organizationId});
export function csvCell(value:unknown){let s=value===null||value===undefined?"":typeof value==="string"?value:typeof value==="object"?JSON.stringify(value):String(value);if(/^[\u0000-\u0020]*[=+@-]/.test(s)||/^[\u0000-\u001f]/.test(s))s="'"+s;s=s.replace(/"/g,'""');return '"'+s+'"';}
assuranceRouter.get("/audit/export.csv",allow("owner","admin","trade_manager","reviewer"),async(req,res,next)=>{try{
 const now=new Date(),from=req.query.from?new Date(String(req.query.from)):new Date(now.getTime()-90*24*60*60*1000),to=req.query.to?new Date(String(req.query.to)):now,limit=Math.min(5000,Math.max(1,Number(req.query.limit)||5000));
 if(!Number.isFinite(from.getTime())||!Number.isFinite(to.getTime())||from>=to||to.getTime()-from.getTime()>366*24*60*60*1000)return res.status(422).json({error:{code:"INVALID_DATE_RANGE",message:"Use a valid date range no longer than 366 days"}});
 const filter:any={...tenant(req),createdAt:{$gte:from,$lt:to}};
 if(req.query.action)filter.action=String(req.query.action).slice(0,100);
 if(req.query.resourceType)filter.resourceType=String(req.query.resourceType).slice(0,100);
 const events=await AuditEvent.find(filter).sort({createdAt:-1}).limit(limit).lean();
 const header=["createdAt","actorId","action","resourceType","resourceId","metadata"];
 const rows=[header.map(csvCell).join(","),...events.map(e=>[e.createdAt,e.actorId,e.action,e.resourceType,e.resourceId,e.metadata].map(csvCell).join(","))];
 res.status(200).setHeader("Content-Type","text/csv; charset=utf-8").setHeader("Content-Disposition",'attachment; filename="tradeclear-audit-export.csv"').send(rows.join("\r\n")+"\r\n");
 }catch(e){next(e);}});
assuranceRouter.get("/shipments/:id/evidence-register",allow("owner","admin","trade_manager","reviewer"),async(req,res,next)=>{try{
 const shipment=await Shipment.findOne({_id:String(req.params.id),...tenant(req)}).lean();
 if(!shipment)return res.status(404).json({error:{code:"SHIPMENT_NOT_FOUND",message:"Shipment not found"}});
 const[exporter,importer,milestones,documents,reviews]=await Promise.all([
  TradeParty.findOne({_id:shipment.exporterId,...tenant(req)}).select("name role countryCode referenceCode").lean(),
  TradeParty.findOne({_id:shipment.importerId,...tenant(req)}).select("name role countryCode referenceCode").lean(),
  ShipmentMilestone.find({shipmentId:shipment._id,...tenant(req)}).sort({createdAt:1}).lean(),
  DocumentRecord.find({shipmentId:shipment._id,...tenant(req)}).sort({createdAt:1}).lean(),
  ReviewCase.find({shipmentId:shipment._id,...tenant(req)}).sort({createdAt:1}).lean()
 ]);
 const resourceIds=[String(shipment._id),...milestones.map(x=>String(x._id)),...documents.map(x=>String(x._id)),...reviews.map(x=>String(x._id))];
 const resourceTypes=["shipment","shipment_milestone","document_record","review_case"];
 const audit=await AuditEvent.find({...tenant(req),$or:[{resourceType:"shipment",resourceId:String(shipment._id)},{resourceType:{$in:resourceTypes.slice(1)},resourceId:{$in:resourceIds.slice(1)}}]}).sort({createdAt:1}).limit(5000).lean();
 res.json({snapshotAt:new Date().toISOString(),scope:"tenant-scoped operational evidence register",shipment,parties:{exporter,importer},milestones,documents,reviews,auditEvents:audit,limitations:["Metadata and application audit events only; no file contents are included.","Audit events are application records, not tamper-proof evidence.","This register is not a customs declaration, legal opinion, regulatory filing or compliance certification."]});
 }catch(e){next(e);}});

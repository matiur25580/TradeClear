import{afterAll,beforeAll,beforeEach,describe,expect,it}from"vitest";
import request from"supertest";
import mongoose from"mongoose";
import{app}from"../src/app.js";
import{signAccessToken}from"../src/lib/tokens.js";
import{AuditEvent,Membership,Organization,ReviewCase,Shipment,ShipmentMilestone,TradeParty,User}from"../src/models/index.js";

const configuredUri=process.env.MONGODB_URI;
const mongoUri=configuredUri?.replace(/\/[^/?]+(?=\?)/,"/tradeclear_workflow_test").replace(/\/[^/?]+$/,"/tradeclear_workflow_test");
const integration=mongoUri?describe:describe.skip;

integration("TradeClear transactional shipment workflows",()=>{
 let organizationId:string,userId:string,token:string;
 const headers=()=>({Authorization:`Bearer ${token}`,"X-Organization-Id":organizationId});
 beforeAll(async()=>{await mongoose.connect(mongoUri!);});
 beforeEach(async()=>{
  await mongoose.connection.dropDatabase();
  await Promise.all(mongoose.modelNames().map(name=>mongoose.model(name).createIndexes()));
  const organization=await Organization.create({name:"TradeClear Test Org",slug:`tradeclear-test-${Date.now()}-${Math.random().toString(16).slice(2)}`});
  const user=await User.create({email:`operator-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`,displayName:"Trade Operator",passwordHash:"synthetic",passwordSalt:"synthetic"});
  organizationId=String(organization._id);userId=String(user._id);token=signAccessToken(userId);
  await Membership.create({organizationId,userId,role:"owner",status:"active"});
 });
 afterAll(async()=>{await mongoose.disconnect();});

 async function createShipment(status:"draft"|"planned"|"arrived"="draft"){
  const exporter=await TradeParty.create({organizationId,name:"Exporter Ltd",role:"exporter",countryCode:"IN",referenceCode:`EXP-${Math.random().toString(16).slice(2)}`});
  const importer=await TradeParty.create({organizationId,name:"Importer Ltd",role:"importer",countryCode:"GB",referenceCode:`IMP-${Math.random().toString(16).slice(2)}`});
  return Shipment.create({organizationId,reference:`SHIP-${Math.random().toString(16).slice(2)}`,direction:"export",originCountry:"IN",destinationCountry:"GB",exporterId:exporter._id,importerId:importer._id,createdBy:userId,status});
 }

 it("allows only one competing shipment transition and records one matching audit event",async()=>{
  const shipment=await createShipment("planned");
  const departed=()=>request(app).patch(`/api/v1/shipments/${shipment.id}/status`).set(headers()).send({status:"in_transit",note:"Carrier departure confirmed"});
  const cancelled=()=>request(app).patch(`/api/v1/shipments/${shipment.id}/status`).set(headers()).send({status:"cancelled",note:"Shipment cancelled by operator"});
  const responses=await Promise.all([departed(),cancelled()]);
  expect(responses.map(r=>r.status).sort()).toEqual([200,409]);
  const stored=await Shipment.findById(shipment._id);
  expect(["in_transit","cancelled"]).toContain(stored?.status);
  expect(stored?.workflowRevision).toBe(1);
  expect(await AuditEvent.countDocuments({organizationId,resourceType:"shipment",resourceId:String(shipment._id),action:"shipment.status_changed"})).toBe(1);
 });

 it("serializes closeout against adding a new incomplete milestone",async()=>{
  const shipment=await createShipment("arrived");
  const close=()=>request(app).patch(`/api/v1/shipments/${shipment.id}/status`).set(headers()).send({status:"closed",note:"Closeout requested"});
  const addMilestone=()=>request(app).post(`/api/v1/shipments/${shipment.id}/milestones`).set(headers()).send({name:"Customs release",notes:"Awaiting customs release"});
  const [closeResponse,milestoneResponse]=await Promise.all([close(),addMilestone()]);
  const stored=await Shipment.findById(shipment._id);
  const milestoneCount=await ShipmentMilestone.countDocuments({organizationId,shipmentId:shipment._id});
  expect(stored?.status==="closed"&&milestoneCount>0).toBe(false);
  if(closeResponse.status===200){expect(milestoneResponse.status).toBe(409);expect(milestoneCount).toBe(0);}
  else{expect(closeResponse.status).toBe(409);expect(milestoneResponse.status).toBe(201);expect(milestoneCount).toBe(1);}
 });

 it("commits milestone status and its audit event together",async()=>{
  const shipment=await createShipment("planned");
  const milestone=await ShipmentMilestone.create({organizationId,shipmentId:shipment._id,name:"Port departure",status:"pending"});
  const response=await request(app).patch(`/api/v1/shipments/${shipment.id}/milestones/${milestone.id}`).set(headers()).send({status:"in_progress",notes:"Cargo handed to carrier"});
  expect(response.status).toBe(200);
  expect((await ShipmentMilestone.findById(milestone._id))?.status).toBe("in_progress");
  const audit=await AuditEvent.findOne({organizationId,resourceType:"shipment_milestone",resourceId:String(milestone._id),action:"shipment_milestone.status_changed"});
  expect(audit?.metadata).toMatchObject({from:"pending",to:"in_progress"});
 });

 it("does not permit child records to be added after shipment closeout",async()=>{
  const shipment=await createShipment("arrived");
  const close=await request(app).patch(`/api/v1/shipments/${shipment.id}/status`).set(headers()).send({status:"closed",note:"No pending operational work"});
  expect(close.status).toBe(200);
  const response=await request(app).post(`/api/v1/shipments/${shipment.id}/reviews`).set(headers()).send({category:"documentation",subject:"Late review"});
  expect(response.status).toBe(409);
  expect(await ReviewCase.countDocuments({organizationId,shipmentId:shipment._id})).toBe(0);
 });
});

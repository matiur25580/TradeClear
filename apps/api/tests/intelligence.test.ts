import{describe,expect,it}from"vitest";import request from"supertest";import{app}from"../src/app.js";import{shipmentStatusAuditMetadata}from"../src/routes/intelligence.js";
describe("TradeClear shipment intelligence access boundaries",()=>{
 it("requires authentication for operations analytics",async()=>{const r=await request(app).get("/api/v1/analytics/overview");expect(r.status).toBe(401);});
 it("requires authentication for shipment timeline",async()=>{const r=await request(app).get("/api/v1/shipments/507f1f77bcf86cd799439011/timeline");expect(r.status).toBe(401);});
 it("requires authentication for shipment readiness",async()=>{const r=await request(app).get("/api/v1/shipments/507f1f77bcf86cd799439011/readiness");expect(r.status).toBe(401);});
 it("requires authentication for shipment status transitions",async()=>{const r=await request(app).patch("/api/v1/shipments/507f1f77bcf86cd799439011/status").send({status:"planned",note:"Plan confirmed"});expect(r.status).toBe(401);});
 it("requires authentication for milestone updates",async()=>{const r=await request(app).patch("/api/v1/shipments/507f1f77bcf86cd799439011/milestones/507f1f77bcf86cd799439012").send({status:"completed",notes:"Completed"});expect(r.status).toBe(401);});
 it("requires authentication for document review",async()=>{const r=await request(app).patch("/api/v1/shipments/507f1f77bcf86cd799439011/documents/507f1f77bcf86cd799439012/review").send({status:"accepted",reviewNote:"Reviewed"});expect(r.status).toBe(401);});
});

describe("shipment status audit metadata",()=>{
 it("records the actual previous status rather than inferring a predecessor from the new status",()=>{
  expect(shipmentStatusAuditMetadata("planned","in_transit","Carrier departure confirmed")).toEqual({from:"planned",to:"in_transit",note:"Carrier departure confirmed"});
  expect(shipmentStatusAuditMetadata("arrived","closed","All closeout checks passed")).toEqual({from:"arrived",to:"closed",note:"All closeout checks passed"});
  expect(shipmentStatusAuditMetadata("planned","cancelled","Shipment cancelled before transit")).toEqual({from:"planned",to:"cancelled",note:"Shipment cancelled before transit"});
 });
});

import{describe,expect,it}from"vitest";import request from"supertest";import{app}from"../src/app.js";
describe("TradeClear shipment intelligence access boundaries",()=>{
 it("requires authentication for operations analytics",async()=>{const r=await request(app).get("/api/v1/analytics/overview");expect(r.status).toBe(401);});
 it("requires authentication for shipment timeline",async()=>{const r=await request(app).get("/api/v1/shipments/507f1f77bcf86cd799439011/timeline");expect(r.status).toBe(401);});
 it("requires authentication for shipment readiness",async()=>{const r=await request(app).get("/api/v1/shipments/507f1f77bcf86cd799439011/readiness");expect(r.status).toBe(401);});
 it("requires authentication for shipment status transitions",async()=>{const r=await request(app).patch("/api/v1/shipments/507f1f77bcf86cd799439011/status").send({status:"planned",note:"Plan confirmed"});expect(r.status).toBe(401);});
 it("requires authentication for milestone updates",async()=>{const r=await request(app).patch("/api/v1/shipments/507f1f77bcf86cd799439011/milestones/507f1f77bcf86cd799439012").send({status:"completed",notes:"Completed"});expect(r.status).toBe(401);});
 it("requires authentication for document review",async()=>{const r=await request(app).patch("/api/v1/shipments/507f1f77bcf86cd799439011/documents/507f1f77bcf86cd799439012/review").send({status:"accepted",reviewNote:"Reviewed"});expect(r.status).toBe(401);});
});

import{describe,expect,it}from"vitest";import request from"supertest";import{app}from"../src/app.js";
describe("TradeClear audit and evidence access boundaries",()=>{
 it("requires authentication for audit CSV export",async()=>{const r=await request(app).get("/api/v1/audit/export.csv");expect(r.status).toBe(401);});
 it("requires authentication for shipment evidence register",async()=>{const r=await request(app).get("/api/v1/shipments/507f1f77bcf86cd799439011/evidence-register");expect(r.status).toBe(401);});
});

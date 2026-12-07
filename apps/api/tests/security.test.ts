import {describe,expect,it} from "vitest";
import request from "supertest";
import {app} from "../src/app.js";
import {signAccessToken,verifyAccessToken} from "../src/lib/tokens.js";

describe("TradeClear protected route authentication matrix",()=>{
  it.each([
    ["GET","/api/v1/parties"],["POST","/api/v1/parties"],
    ["GET","/api/v1/products"],["POST","/api/v1/products"],
    ["GET","/api/v1/shipments"],["POST","/api/v1/shipments"],
    ["POST","/api/v1/shipments/507f1f77bcf86cd799439011/milestones"],
    ["POST","/api/v1/shipments/507f1f77bcf86cd799439011/documents"],
    ["GET","/api/v1/reviews"],["POST","/api/v1/shipments/507f1f77bcf86cd799439011/reviews"],
    ["PATCH","/api/v1/reviews/507f1f77bcf86cd799439011/decision"],["GET","/api/v1/audit"],
    ["GET","/api/v1/analytics/overview"],
    ["GET","/api/v1/shipments/507f1f77bcf86cd799439011/timeline"],
    ["PATCH","/api/v1/shipments/507f1f77bcf86cd799439011/status"],
    ["PATCH","/api/v1/shipments/507f1f77bcf86cd799439011/milestones/507f1f77bcf86cd799439012"],
    ["PATCH","/api/v1/shipments/507f1f77bcf86cd799439011/documents/507f1f77bcf86cd799439012/review"],
    ["GET","/api/v1/shipments/507f1f77bcf86cd799439011/readiness"],
    ["GET","/api/v1/audit/export.csv"],
    ["GET","/api/v1/shipments/507f1f77bcf86cd799439011/evidence-register"]
  ])("rejects anonymous %s %s",async(method,path)=>{
    const r=await request(app)[method.toLowerCase() as "get"|"post"|"patch"](path).send({});
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe("UNAUTHENTICATED");
  });
  it("rejects malformed bearer tokens",async()=>{
    const r=await request(app).get("/api/v1/shipments").set("Authorization","Bearer malformed.token");
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe("INVALID_TOKEN");
  });
  it("requires an organization header even when the access token is valid",async()=>{
    const token=signAccessToken("507f1f77bcf86cd799439011");
    const r=await request(app).get("/api/v1/shipments").set("Authorization",`Bearer ${token}`);
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe("ORGANIZATION_REQUIRED");
  });
  it("does not accept a forged organization header as authentication",async()=>{
    const r=await request(app).get("/api/v1/shipments").set("X-Organization-Id","507f1f77bcf86cd799439011");
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe("UNAUTHENTICATED");
  });
});

describe("TradeClear access token verification",()=>{
 it("accepts a valid token and rejects extra or non-canonical segments",()=>{
  const token=signAccessToken("507f1f77bcf86cd799439011");
  expect(verifyAccessToken(token)).toBe("507f1f77bcf86cd799439011");
  expect(verifyAccessToken(token+".extra")).toBeNull();
  expect(verifyAccessToken(token+"=")).toBeNull();
 });
 it("rejects malformed and empty tokens",()=>{
  expect(verifyAccessToken("")).toBeNull();
  expect(verifyAccessToken("a.b.c")).toBeNull();
 });
});

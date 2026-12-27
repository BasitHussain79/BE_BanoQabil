import { test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import supertest from "supertest";
import { createApp } from "../src/app.js";
import { User } from "../src/models/index.js";
import { listingQuery, pagination } from "../src/utils/query.js";
test("query sanitizes regex and pagination", () => {
  assert.equal(listingQuery({q:"a.*"}).title.$regex,"a\\.\\*");
  assert.deepEqual(pagination({page:"2",limit:"12"}),{skip:12,limit:12});
});
test("signup, authorization, moderation, images, favorites, conversations and reports", async () => {
  const mongo = await MongoMemoryReplSet.create({ replSet: { count:1 } });
  const codes = new Map(), stored = new Set();
  try {
    await mongoose.connect(mongo.getUri());
    const client = supertest(createApp({
      config:{jwtSecret:"a".repeat(40),otpSecret:"b".repeat(40)},
      email:{send:async(email,code)=>codes.set(email,code)},
      images:{upload:async()=>{const publicId="photo-"+stored.size;stored.add(publicId);return {publicId,url:"https://example.test/"+publicId};},destroy:async id=>stored.delete(id)}
    }));
    const password="StrongPassword123";
    const create = async (email,role) => {
      await client.post("/api/auth/signup").send({name:"Test user",email,password}).expect(201);
      await client.post("/api/auth/verify").send({email,code:codes.get(email)}).expect(200);
      if(role) await User.updateOne({email},{$set:{role}});
      const result=await client.post("/api/auth/login").send({email,password}).expect(200);
      return "Bearer "+result.body.data.token;
    };
    const admin=await create("admin@example.test","admin"),seller=await create("seller@example.test"),buyer=await create("buyer@example.test");
    const cat=(await client.post("/api/category").set("Authorization",admin).send({name:"Electronics"}).expect(201)).body.data._id;
    await client.post("/api/category").set("Authorization",buyer).send({name:"Unauthorized"}).expect(403);
    const ad=(await client.post("/api/ads").set("Authorization",seller).send({title:"Test laptop",description:"A working laptop in good condition.",price:5000,city:"Karachi",category:cat,condition:"used"}).expect(201)).body.data._id;
    await client.get("/api/ads/"+ad).expect(404);
    await client.patch("/api/ads/"+ad).set("Authorization",buyer).send({title:"Not mine"}).expect(404);
    await client.post("/api/ads/"+ad+"/publish").set("Authorization",seller).expect(409);
    await client.post("/api/ads/"+ad+"/images").set("Authorization",seller).attach("images",Buffer.from("not image"),{filename:"bad.png",contentType:"image/png"}).expect(422);
    const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=","base64");
    await client.post("/api/ads/"+ad+"/images").set("Authorization",seller).attach("images",png,{filename:"photo.png",contentType:"image/png"}).expect(201);
    await client.post("/api/ads/"+ad+"/publish").set("Authorization",seller).expect(200);
    await client.patch("/api/market/moderation/ads/"+ad).set("Authorization",buyer).send({decision:"approve"}).expect(403);
    await client.patch("/api/market/moderation/ads/"+ad).set("Authorization",admin).send({decision:"approve"}).expect(200);
    await client.get("/api/ads/"+ad).expect(200);
    assert.equal((await client.get("/api/ads?q=laptop&city=karachi").expect(200)).body.data.length,1);
    await client.put("/api/market/favorites/"+ad).set("Authorization",buyer).expect(200);
    assert.equal((await client.get("/api/market/favorites").set("Authorization",buyer).expect(200)).body.data.length,1);
    const conv=(await client.post("/api/market/conversations/"+ad).set("Authorization",buyer).expect(201)).body.data._id;
    await client.post("/api/market/conversations/"+conv+"/messages").set("Authorization",buyer).send({text:"Available?"}).expect(201);
    await client.get("/api/market/conversations/"+conv+"/messages").set("Authorization",admin).expect(404);
    await client.get("/api/market/conversations/"+conv+"/messages").set("Authorization",seller).expect(200);
    const report=(await client.post("/api/market/reports/"+ad).set("Authorization",buyer).send({reason:"Please review this listing"}).expect(201)).body.data._id;
    await client.patch("/api/market/moderation/reports/"+report).set("Authorization",admin).expect(200);
    await client.post("/api/ads/"+ad+"/sold").set("Authorization",seller).expect(200);
    await client.post("/api/ads/"+ad+"/delete").set("Authorization",seller).expect(200);
    assert.equal(stored.size,0);
  } finally {await mongoose.disconnect();await mongo.stop();}
});

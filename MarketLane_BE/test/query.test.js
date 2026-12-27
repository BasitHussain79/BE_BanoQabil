import {test} from "node:test";
import assert from "node:assert/strict";
import {listingQuery,pagination} from "../src/utils/query.js";
import {makeOtp,hashOtp} from "../src/utils/otp.js";
test("pagination converts HTTP strings",()=>assert.deepEqual(pagination({page:"2",limit:"12"}),{skip:12,limit:12}));
test("search escapes regular expression metacharacters",()=>{
 assert.equal(listingQuery({q:"a.*"}).title.$regex,"a\\.\\*");
 assert.equal(listingQuery({city:"Karachi"}).city.$regex,"^Karachi$");
 assert.deepEqual(listingQuery({minPrice:100,maxPrice:1000}).price,{$gte:100,$lte:1000});
});
test("OTP is six digits and digest is scoped to email and purpose",()=>{
 const code=makeOtp();assert.match(code,/^\d{6}$/);
 assert.equal(hashOtp("test@example.test",code,"secret"),hashOtp("test@example.test",code,"secret"));
 assert.notEqual(hashOtp("reset:test@example.test",code,"secret"),hashOtp("test@example.test",code,"secret"));
});

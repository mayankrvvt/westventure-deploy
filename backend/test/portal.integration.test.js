// Run with PORTAL_TEST_MONGO=mongodb://127.0.0.1:27017 npm test.
// Always use a fresh random database. No external email is sent.
import test from "node:test";
import assert from "node:assert/strict";
import {randomBytes,createHash} from "node:crypto";
import {spawn,execFileSync} from "node:child_process";
import {once} from "node:events";
import {writeFileSync} from "node:fs";
import mongoose from "mongoose";
import {hashPassword} from "../services/passwords.js";

test("two isolated clients, onboarding, admin records, PDF and reset revocation",
  {skip:!process.env.PORTAL_TEST_MONGO,timeout:45000}, async t=>{
  const base=process.env.PORTAL_TEST_MONGO;
  assert.match(base,/^mongodb:\/\/127\.0\.0\.1:\d+$/);
  const secret=()=>randomBytes(24).toString("hex");
  const password=secret(), adminEmail="internal@example.org";
  const env={...process.env,MONGODB_URI:base+"/portal_test_"+secret(),PORT:"51687",
    JWT_SECRET:secret(),ADMIN_EMAIL:adminEmail,ADMIN_PASSWORD_HASH:await hashPassword(password),
    ADMIN_EMAIL_2:"second@example.org",ADMIN_PASSWORD_HASH_2:await hashPassword("second-"+password),RESEND_API_KEY:"",SMTP_HOST:"",NODE_ENV:"production",CLIENT_URL:"http://localhost:5173",TRUST_PROXY_HOPS:"0"};
  await mongoose.connect(env.MONGODB_URI);
  t.after(async()=>{await mongoose.connection.dropDatabase();await mongoose.disconnect();});
  for(let i=0;i<2;i++) execFileSync(process.execPath,["scripts/migrate-client-portal.js"],{env});
  const child=spawn(process.execPath,["server.js"],{env,stdio:["ignore","pipe","inherit"]});
  t.after(async()=>{if(child.exitCode===null){const done=once(child,"exit");child.kill();await done;}});
  const url="http://127.0.0.1:"+env.PORT+"/api";
  for(let i=0;i<80;i++){try{if((await fetch(url+"/health")).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  async function api(path,token,body,status=200,method=body?"POST":"GET"){
    const r=await fetch(url+path,{method,headers:{"content-type":"application/json",authorization:token?"Bearer "+token:"","x-forwarded-for":"198.51.100.11"},body:body ? JSON.stringify(body) : undefined});
    if(r.status!==status) assert.fail(path+" "+r.status+" "+await r.text());
    return path.endsWith("/pdf") && r.ok ? Buffer.from(await r.arrayBuffer()) : r.json();
  }
  const signup=i=>api("/auth/client/signup",null,{companyName:"Acme ("+i+")",contactPerson:"Renée Lee",phone:"+1 555 111 3333",email:i+"@example.org",password,services:i===1?["Staffing","Campus Talent"]:[]},201);
  const a=await signup(1), b=await signup(2);
  assert.deepEqual([a.client.clientNumber,b.client.clientNumber],[1,2]);
  const {token:admin}=await api("/admin/login",null,{email:adminEmail,password});
  const second=await api("/admin/login",null,{email:env.ADMIN_EMAIL_2,password:"second-"+password});
  await api("/admin/login",null,{email:env.ADMIN_EMAIL_2,password},401);
  assert.deepEqual(await api("/admin/portal/contracts",second.token),[]);
  const health=await fetch(url+"/health",{headers:{Origin:env.CLIENT_URL}});
  assert.equal(health.headers.get("access-control-allow-origin"),env.CLIENT_URL);
  assert.equal((await health.json()).database,"connected");
  const foreign=await fetch(url+"/health",{headers:{Origin:"https://unrelated.example.org"}});
  assert.equal(foreign.headers.get("access-control-allow-origin"),null);
  await api("/admin/portal/contracts",a.token,null,403);
  await api("/client/dashboard",admin,null,403);
  await api("/client/dashboard",a.token,null,403);
  for(const {token} of [a,b]){
    const p=await api("/auth/client/profile",token);
    const sign={accepted:true,signature:"Renée Lee",signerName:"Renée Lee",agreementId:p.agreement.id};
    await api("/client/contract",token,{...sign,accepted:false},400);
    await api("/client/contract",token,{...sign,agreementId:"stale"},409);
    await api("/client/contract",token,sign,201);
    await api("/client/contract",token,sign,409);
    const profile=await api("/auth/client/profile",token);
    assert.ok(profile.contract.signedAt);
    await api("/client/onboarding/complete",token,{});
  }
  assert.equal((await api("/auth/client/login",null,{email:"1@example.org",password})).client.signed,true);
  const contracts=await api("/admin/portal/contracts",admin);
  assert.equal(contracts.length,2);
  const c=contracts.find(x=>x.clientNumber===1);
  const pdfPath="/admin/portal/contracts/"+c.id+"/pdf";
  await api(pdfPath,b.token,null,403);
  const pdf=await api(pdfPath,admin);
  assert.ok(pdf.toString("ascii").startsWith("%PDF-"));
  if(process.env.PORTAL_TEST_PDF)writeFileSync(process.env.PORTAL_TEST_PDF,pdf);
  const signed=await mongoose.connection.collection("contracts").findOne({clientNumber:1});
  assert.ok(!signed.ipAddress.includes("198.51.100.11"));
  assert.equal(signed.signature,"Renée Lee");
  await api("/client/staffing-requests",b.token,{role:"Cook",positions:1},403);
  await api("/client/staffing-requests",a.token,{role:"Cook",positions:2,details:"Acme (1) and Renée Lee"},201);
  const path="/admin/portal/clients/"+c.clientId+"/records";
  await api(path,b.token,{category:"leads",title:"Denied"},403);
  for(const category of ["leads","calendar","reports","invoices","hr-services"]){
    const {record}=await api(path,admin,{category,title:"Acme (1)",amount:42,eventDate:"2027-01-02",programType:"Candidate shared"},201);
    const edit="/admin/portal/records/"+record._id;
    await api(edit,admin,{status:"Placed",details:"Renée Lee and Acme (2)"},200,"PATCH");
    const dash=await api("/client/dashboard",a.token);
    assert.ok(!JSON.stringify(dash).match(/Acme|Renée/));
    assert.ok(dash.records.some(x=>x.status==="Placed"));
    assert.equal((await api("/client/dashboard?clientId="+c.clientId,b.token)).records.length,0);
    await api(edit,admin,null,200,"DELETE");
  }
  for(const [role,collection,query,session,protectedPath] of [
    ["client","users",{email:"1@example.org"},a.token,"/client/dashboard"],
    ["admin","admincredentials",{_id:adminEmail},admin,"/admin/portal/contracts"]]){
    const token=secret().padEnd(64,"0");
    await mongoose.connection.collection(collection).updateOne(query,{$set:{
      passwordResetHash:createHash("sha256").update(token).digest("hex"),passwordResetExpires:new Date(Date.now()+60000)
    }},{upsert:true});
    const body={token,password:secret()}, path="/auth/"+role+"/reset-password";
    await api(path,null,body);
    await api(path,null,body,400);
    await api(protectedPath,session,null,401);
    await api("/admin/portal/contracts",second.token);
    await api(role==="admin"?"/admin/login":"/auth/client/login",null,{email:role==="admin"?adminEmail:"1@example.org",password:body.password});
  }
});

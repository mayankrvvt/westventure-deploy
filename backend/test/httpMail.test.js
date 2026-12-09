import test from "node:test";
import assert from "node:assert/strict";
import {createPasswordResetMailer} from "../services/passwordResetMailer.js";
import {createContactMailer} from "../services/contactMailer.js";
test("HTTPS mail uses the verified sender and routes resets and replies separately",async t=>{
  const env={RESEND_API_KEY:"test",SMTP_FROM_EMAIL:"sender@example.org",CONTACT_TO_EMAIL:"sales@example.org"};
  const sent=[];
  t.mock.method(globalThis,"fetch",async(url,options)=>{
    assert.equal(url,"https://api.resend.com/emails");
    sent.push(JSON.parse(options.body));
    return {ok:true};
  });
  await createPasswordResetMailer({env})({email:"client@example.org",resetUrl:"http://localhost:5173/client/reset-password#token=test"});
  await createContactMailer({env})({name:"Sample",email:"visitor@example.org",message:"Hello"});
  assert.equal(sent[0].to,"client@example.org");
  assert.match(sent[0].text,/#token=test/);
  assert.equal(sent[1].from,env.SMTP_FROM_EMAIL);
  assert.equal(sent[1].to,env.CONTACT_TO_EMAIL);
  assert.equal(sent[1].reply_to,"visitor@example.org");
});

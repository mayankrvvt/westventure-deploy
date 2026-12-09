import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
import {Writable} from "node:stream";
import {hashAdminPassword} from "../services/passwords.js";

if (!stdin.isTTY) throw new Error("Run this command in an interactive terminal.");
const silent=new Writable({write(_chunk,_encoding,done){done();}});
const prompt=createInterface({input:stdin,output:silent,terminal:true});
try {
  stdout.write("Admin password (hidden, 10–128 characters): ");
  const password=await prompt.question("");
  stdout.write("\nRepeat password: ");
  const confirmation=await prompt.question("");
  stdout.write("\n");
  if(password!==confirmation || password.length<10 || password.length>128)
    throw new Error("Passwords must match and contain 10–128 characters.");
  console.log(await hashAdminPassword(password));
} finally {prompt.close();}

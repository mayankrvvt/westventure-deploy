import fs from "node:fs/promises";
const raw=process.argv[2];
if(!raw) throw new Error("Run npm run connect-api -- https://YOUR-SERVICE.onrender.com");
const url=new URL(raw);
if(url.protocol!=="https:" || url.username || url.password || url.pathname!=="/" || url.search || url.hash)
  throw new Error("Use only the public HTTPS service origin.");
const origin="http://localhost:5173";
const response=await fetch(url.origin+"/api/health",{headers:{Origin:origin},signal:AbortSignal.timeout(120000)});
if(!response.ok || (await response.json()).database!=="connected") throw new Error("The API did not confirm a database connection.");
if(response.headers.get("access-control-allow-origin")!==origin) throw new Error("Set CLIENT_URL on Render to "+origin);
const file=new URL("../.env.development.local",import.meta.url);
const current=await fs.readFile(file,"utf8").catch(err=>{if(err.code==="ENOENT")return "";throw err});
const lines=current.split(/\r?\n/).filter(line=>!/^\s*VITE_API_URL\s*=/.test(line));
await fs.writeFile(file,lines.join("\n").trimEnd()+"\nVITE_API_URL="+url.origin+"\n",{mode:0o600});
console.log("MongoDB and the local origin are verified. Restart npm run dev and open "+origin+"/lead-portal");

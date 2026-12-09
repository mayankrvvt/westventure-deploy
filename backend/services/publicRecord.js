import Client from "../models/Client.js";

// Keep account identifiers out of dashboard payloads, including free-text
// fields copied from internal notes. Other companies are never identified.
export async function dashboardRecords(records, client) {
  if (!records.length) return [];
  const names = new Map();
  const normalize = value => value.normalize("NFC").trim().replace(/\s+/gu," ").toLowerCase();
  for await (const account of Client.find().select("companyName contactPerson").lean().cursor()) {
    for (const value of [account.companyName,account.contactPerson]) {
      if (value) names.set(normalize(value),"[private]");
    }
  }
  for (const value of [client.companyName,client.contactPerson]) {
    if (value) names.set(normalize(value),"Client "+client.clientNumber);
  }
  const keys = [...names.keys()].filter(Boolean).sort((a,b)=>b.length-a.length);
  const patterns = [];
  for (let start=0;start<keys.length;start+=250) {
    const alternatives = keys.slice(start,start+250).map(name =>
      name.replace(/[.*+?^${}()|[\]\\]/g,"\\$&").replace(/ /g,"\\s+"));
    patterns.push(new RegExp(alternatives.join("|"),"giu"));
  }
  const clean = value => patterns.reduce((text,pattern) =>
    text.replace(pattern,match=>names.get(normalize(match)) || "[private]"),(value || "").normalize("NFC"));
  return records.map(({_id,category,positions,eventDate,amount,title,details,status,programType}) =>
    ({_id,category,positions,eventDate,amount,title:clean(title),details:clean(details),
      status:clean(status),programType:clean(programType)}));
}

import PDFDocument from "pdfkit";
import {fileURLToPath} from "node:url";

const font = fileURLToPath(new URL("../fonts/DejaVuSans.ttf",import.meta.url));

export async function createContractPdf({clientNumber,companyName,contract}) {
  const doc = new PDFDocument({size:"A4",margin:52,info:{Title:"West Ventures signed service agreement"}});
  const chunks = [];
  const complete = new Promise((resolve,reject)=>{
    doc.on("data",chunk=>chunks.push(chunk));
    doc.once("end",()=>resolve(Buffer.concat(chunks)));
    doc.once("error",reject);
  });
  doc.font(font).fontSize(11).fillColor("#8a5b00").text("WEST VENTURES MARKETING INC.");
  doc.moveDown().fontSize(21).fillColor("#1d1b17").text("Client services agreement");
  doc.moveDown().fontSize(11).text("Client "+clientNumber+"  |  "+companyName);
  doc.text("Services  •  "+(contract.services.join(", ") || "To be confirmed"));
  doc.moveDown().fontSize(14).text("Terms, rights and responsibilities");
  doc.moveDown(.5).fontSize(10).text(contract.terms,{lineGap:2});
  doc.moveDown().fontSize(14).text("Electronic acceptance");
  doc.moveDown(.5).fontSize(10);
  for (const [key,value] of Object.entries({
    Status:contract.status || "signed",Signer:contract.signerName,
    Signature:contract.signature,"Signed (UTC)":new Date(contract.signedAt).toISOString(),
    "IP address":contract.ipAddress || "Not recorded","Agreement ID":contract._id || ""
  })) doc.text(key+"  •  "+value,{lineGap:3});
  doc.end();
  return complete;
}

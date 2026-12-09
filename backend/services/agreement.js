import { createHash } from "node:crypto";
export const contractTerms = [
  "West Ventures Marketing Inc. will provide the services selected in the client account, subject to a written service scope agreed by both parties.",
  "The client is responsible for providing accurate business, role, and candidate requirements, responding to requests in a timely manner, and paying invoices according to their stated terms.",
  "West Ventures will use reasonable care to deliver the agreed services, keep client information confidential, and provide progress updates through the client portal.",
  "The client may request service changes or cancellation by contacting their onboarding manager. Changes take effect only after both parties confirm them in writing.",
  "Each party will comply with applicable Canadian privacy and employment laws. Electronic signatures and records may be used for this agreement.",
  "This agreement records the services selected at signing. Detailed deliverables, fees, and timelines are confirmed separately in the applicable service proposal or invoice.",
].join("\n\n");

export function agreementId(client) {
  return createHash("sha256").update(JSON.stringify([contractTerms, client.companyName, client.services])).digest("hex");
}

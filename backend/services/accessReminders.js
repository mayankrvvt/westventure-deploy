import { randomUUID } from "node:crypto";
import Client from "../models/Client.js";
import User from "../models/User.js";
import { adminAccounts } from "./adminAccounts.js";
import { day } from "./clientAccess.js";
import { sendPortalEmail } from "./portalMailer.js";

export async function runAccessReminders(now = new Date(), send = sendPortalEmail) {
  await Client.updateMany({ accessStatus: "Active", accessValidUntil: { $lte: now } }, [{
    $set: {
      accessStatus: "Expired",
      accessHistory: {
        $concatArrays: [{ $ifNull: ["$accessHistory", []] }, [{
          action: "Expired", at: "$accessValidUntil", validUntil: "$accessValidUntil",
        }]],
      },
    },
  }]);
  const due = { accessStatus: "Active", accessValidUntil: { $gt: now, $lte: new Date(+now + 5 * day) } };
  const adminEmails = [...adminAccounts().keys()];
  for await (const candidate of Client.find(due).select("accessValidUntil").lean().cursor()) {
    const key = randomUUID();
    const claimedAt = new Date();
    const client = await Client.findOneAndUpdate({
      ...due,
      _id: candidate._id,
      $or: [{ "reminderClaim.until": { $exists: false } }, { "reminderClaim.until": { $lte: claimedAt } }],
    }, {
      $set: { reminderClaim: { key, until: new Date(+claimedAt + 5 * 60 * 1000) } },
    }, { new: true }).populate({ path: "userId", select: "email", model: User });
    if (!client) continue;
    const claim = { _id: client._id, accessStatus: "Active", "reminderClaim.key": key };
    try {
      const number = `CL-${String(client.clientNumber).padStart(4, "0")}`;
      const recipients = new Set([client.userId?.email, ...adminEmails].filter(Boolean));
      for (const email of recipients) {
        if (client.reminderSent.includes(email)) continue;
        if (!await Client.exists({ ...claim, accessValidUntil: { $gt: new Date() } })) break;
        try {
          await send({
            to: email,
            subject: "West Ventures portal access expires soon",
            text: `Portal access for ${number} is valid until ${client.accessValidUntil.toISOString().slice(0, 10)} (UTC). Contact West Ventures to arrange your renewal.`,
          });
          await Client.updateOne(claim, { $addToSet: { reminderSent: email } });
        } catch {
          console.error("Access reminder could not be sent. Delivery will be retried.");
        }
      }
    } finally {
      await Client.updateOne(claim, { $unset: { reminderClaim: 1 } });
    }
  }
}

export function startAccessReminders() {
  let running = false;
  async function run() {
    if (running) return;
    running = true;
    try {
      await runAccessReminders();
    } catch {
      console.error("Portal access maintenance failed. It will be retried.");
    } finally {
      running = false;
    }
  }
  void run();
  setInterval(run, 15 * 60 * 1000).unref();
}

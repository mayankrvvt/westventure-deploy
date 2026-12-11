// Run against a local MongoDB replica set. All data and mail in this test are fictional.
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import mongoose from "mongoose";
import { hashPassword } from "../services/passwords.js";
import { runAccessReminders } from "../services/accessReminders.js";

test("portal migration, invitation lifecycle, tenant isolation, invoices and access renewal",
  { skip: !process.env.PORTAL_TEST_MONGO, timeout: 60000 }, async t => {
  const base = process.env.PORTAL_TEST_MONGO;
  assert.match(base, /^mongodb:\/\/127\.0\.0\.1:\d+(?:\?replicaSet=[a-zA-Z0-9_-]+)?$/);
  const uri = new URL(base);
  const secret = () => randomBytes(16).toString("hex");
  uri.pathname = "/portal_test_" + secret();
  const password = secret();
  const adminEmail = "internal@example.org";
  const dir = await mkdtemp(join(tmpdir(), "west-portal-test-"));
  const intercept = join(dir, "mail.mjs");
  const mailLog = join(dir, "mail.jsonl");
  await writeFile(intercept, `
    import { appendFile } from "node:fs/promises";
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      if (url === "https://api.resend.com/emails") {
        await appendFile(${JSON.stringify(mailLog)}, options.body + "\\n");
        return new Response(null, {status: 200});
      }
      return realFetch(url, options);
    };
  `);
  const env = {
    ...process.env, MONGODB_URI: uri.toString(), PORT: "51687",
    JWT_SECRET: secret(), ADMIN_EMAIL: adminEmail, ADMIN_PASSWORD_HASH: await hashPassword(password),
    ADMIN_EMAIL_2: "", RESEND_API_KEY: "test", SMTP_FROM_EMAIL: adminEmail,
    NODE_ENV: "production", CLIENT_URL: "http://localhost:5173", TRUST_PROXY_HOPS: "0",
  };
  await mongoose.connect(env.MONGODB_URI);
  let child;
  t.after(async () => {
    if (child?.exitCode === null && child.signalCode === null) {
      const done = once(child, "exit"); child.kill(); await done;
    }
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    await rm(dir, { recursive: true, force: true });
  });
  const db = mongoose.connection.db;
  const legacyUser = (await db.collection("users").insertOne({ email: "legacy@example.org", role: "client", passwordHash: await hashPassword(password) })).insertedId;
  const legacy = (await db.collection("clients").insertOne({
    userId: legacyUser, clientNumber: 9, companyName: "Legacy Company", services: ["Staffing"], onboardingStatus: "active",
  })).insertedId;
  await db.collection("contracts").insertOne({ clientId: legacy, signature: "Legacy Name" });
  await db.collection("clientrecords").insertMany([
    { clientId: legacy, category: "hr-services", title: "Private Name", details: "Private Name", status: "Private Name" },
    { clientId: legacy, category: "invoices", title: "Previous service", amount: 42, status: "Paid" },
  ]);
  execFileSync(process.execPath, ["scripts/migrate-client-portal.js"], { env });
  assert.equal(await db.collection("contracts").countDocuments({ clientId: legacy }), 1);
  assert.equal((await db.collection("clientrecords").findOne({ clientId: legacy, category: "hr-services" })).title, "Private Name");
  execFileSync(process.execPath, ["scripts/migrate-client-portal.js", "--drop-contracts", "--scrub-legacy-hr"], { env });
  execFileSync(process.execPath, ["scripts/migrate-client-portal.js"], { env });
  assert.equal(await db.listCollections({ name: "contracts" }).hasNext(), false);
  assert.equal((await db.collection("clients").findOne({ _id: legacy })).accessStatus, "Active");
  assert.equal((await db.collection("clientrecords").findOne({ clientId: legacy, category: "hr-services" })).title, "EMP-001");
  assert.doesNotMatch(JSON.stringify(await db.collection("clientrecords").findOne({ clientId: legacy, category: "hr-services" })), /Private Name/);
  assert.equal(await db.collection("invoices").countDocuments({ clientId: legacy, published: false }), 1);

  child = spawn(process.execPath, ["--import", intercept, "server.js"], { env, stdio: ["ignore", "ignore", "inherit"] });
  const url = "http://127.0.0.1:" + env.PORT + "/api";
  for (let i = 0; i < 80; i++) {
    try { if ((await fetch(url + "/health")).ok) break; } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  async function api(path, token, body, status = 200, method = body ? "POST" : "GET") {
    const response = await fetch(url + path, {
      method, headers: { "content-type": "application/json", authorization: token ? "Bearer " + token : "" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (response.status !== status) assert.fail(path + " " + response.status + " " + await response.text());
    return path.endsWith("/pdf") && response.ok ? Buffer.from(await response.arrayBuffer()) : response.json();
  }
  const { token: admin } = await api("/admin/login", null, { email: adminEmail, password });
  const readToken = async email => {
    const mail = (await readFile(mailLog, "utf8")).trim().split("\n").map(line => JSON.parse(line));
    return mail.filter(message => message.to === email).at(-1).text.match(/#token=([a-f0-9]{64})/)[1];
  };
  const invite = (email, delivery) => api("/admin/portal/clients", admin, { companyName: email, email, phone: "+1 555 123 4567", delivery }, 201);
  const accept = (token, expected = 200) => api("/auth/client/accept-invitation", null, { token, password }, expected);
  const login = (email, expected = 200) => api("/auth/client/login", null, { email, password }, expected);
  const aEmail = "client-a@example.org", bEmail = "client-b@example.org";
  const { clientId: id } = await invite(aEmail);
  const before = await readToken(aEmail);
  const account = "/admin/portal/clients/" + id;
  await api(account + "/invitation", admin, { action: "revoke" });
  await accept(before, 400);
  await api(account + "/invitation", admin, { action: "resend" });
  const current = await readToken(aEmail);
  assert.notEqual(current, before);
  assert.equal(await db.collection("clients").countDocuments({ invitationHash: current }), 0);
  const acceptResults = await Promise.all([1, 2].map(() => fetch(url + "/auth/client/accept-invitation", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: current, password }),
  })));
  assert.deepEqual(acceptResults.map(result => result.status).sort(), [200, 400]);
  const mailBeforeManual = await readFile(mailLog, "utf8");
  const { clientId: secondId, url: manualUrl } = await invite(bEmail, "manual");
  const manual = new URL(manualUrl);
  assert.equal(manual.origin, env.CLIENT_URL);
  assert.equal(manual.pathname, "/client/accept-invitation");
  const secondInvite = new URLSearchParams(manual.hash.slice(1)).get("token");
  assert.match(secondInvite, /^[a-f0-9]{64}$/);
  const secondAccount = `/admin/portal/clients/${secondId}`;
  assert.ok(!JSON.stringify(await api(secondAccount, admin)).includes(secondInvite));
  await db.collection("clients").updateOne({ _id: new mongoose.Types.ObjectId(secondId) },
    { $set: { invitationExpires: new Date(Date.now() - 1000) } });
  await accept(secondInvite, 400);
  const replacement = await api(secondAccount + "/invitation", admin, { action: "link" });
  const replacementToken = new URLSearchParams(new URL(replacement.url).hash.slice(1)).get("token");
  assert.notEqual(replacementToken, secondInvite);
  assert.equal(await readFile(mailLog, "utf8"), mailBeforeManual);
  await accept(replacementToken);
  await api(secondAccount + "/invitation", admin, { action: "link" }, 404);
  await api("/auth/client/signup", null, {}, 404);
  await api("/client/contract", null, {}, 404);
  const a = await login(aEmail);
  const b = await login(bEmail);
  assert.equal(a.client.clientNumber, 10);
  assert.ok(new Date(a.client.accessValidUntil) > new Date());
  await api("/admin/portal/services", admin, { name: "Recruitment" }, 201);
  await api(account + "/services", admin, { services: ["Recruitment"] }, 200, "PATCH");
  await api(account + "/records", admin, { category: "leads", title: "Shared lead", status: "Open" }, 201);
  await api(account + "/records", admin, { category: "calendar", title: "Review", eventDate: "2027-06-03" }, 201);
  await api(account + "/records", admin, {
    category: "hr-services", title: "Private Name", details: "Private Name", status: "Placed", programType: "Candidate placed",
  }, 201);
  const dashboard = await api("/client/dashboard", a.token);
  assert.deepEqual(dashboard.services, ["Recruitment"]);
  assert.deepEqual(dashboard.records.map(record => record.title).sort(), ["EMP-002", "Review", "Shared lead"]);
  assert.doesNotMatch(JSON.stringify(dashboard), /Private Name|accessHistory/);
  assert.equal((await api("/client/dashboard?clientId=" + id, b.token)).records.length, 0);
  await api(account, a.token, null, 403);

  const fields = {
    invoiceNumber: "INV-100", date: "2027-06-01", dueDate: "2027-06-15",
    items: [{ description: "Recruitment", quantity: 2, unitPrice: "12.75" }],
    tax: "2.30", status: "Unpaid", published: false,
  };
  const { invoice } = await api(account + "/invoices", admin, fields, 201);
  assert.equal(invoice.totalCents, 2780);
  const pdf = "/client/invoices/" + invoice._id + "/pdf";
  await api(pdf, a.token, null, 404);
  await api("/admin/portal/invoices/" + invoice._id, admin, { ...fields, status: "Paid", published: true }, 200, "PATCH");
  assert.equal((await api("/client/dashboard", a.token)).invoices[0].status, "Paid");
  assert.equal((await api("/client/dashboard", b.token)).invoices.length, 0);
  await api(pdf, b.token, null, 404);
  assert.match((await api(pdf, a.token)).toString("ascii"), /^%PDF-/);

  const due = new Date(Date.now() + 4 * 86400000);
  await db.collection("clients").updateOne({ _id: new mongoose.Types.ObjectId(id) }, { $set: { accessValidUntil: due } });
  const previousAdmin = process.env.ADMIN_EMAIL;
  process.env.ADMIN_EMAIL = adminEmail;
  const delivered = [];
  try {
    const send = async mail => { delivered.push(mail.to); };
    await Promise.all([runAccessReminders(new Date(), send), runAccessReminders(new Date(), send)]);
    await runAccessReminders(new Date(), send);
  } finally {
    if (previousAdmin === undefined) delete process.env.ADMIN_EMAIL;
    else process.env.ADMIN_EMAIL = previousAdmin;
  }
  assert.deepEqual(delivered.sort(), [aEmail, adminEmail].sort());

  await api(account + "/access", admin, { action: "extend" }, 200, "PATCH");
  const renewed = (await api(account, admin)).client.accessValidUntil;
  assert.ok(new Date(renewed) > due);
  await api(account + "/access", admin, { action: "extend", date: "2100-12-31" }, 200, "PATCH");
  assert.equal((await api(account, admin)).client.accessValidUntil, "2100-12-31T23:59:59.999Z");
  await api(account + "/access", admin, { action: "suspend" }, 200, "PATCH");
  await api(pdf, a.token, null, 403);
  await api(account + "/access", admin, { action: "reactivate", note: "Offline reference 431" }, 200, "PATCH");
  await api("/client/dashboard", a.token, null, 401);
  const active = await login(aEmail);
  await db.collection("clients").updateOne({ _id: new mongoose.Types.ObjectId(id) }, { $set: { accessValidUntil: new Date(Date.now() - 1000) } });
  const expired = "Your access has expired. Please contact the administrator.";
  assert.equal((await login(aEmail, 403)).message, expired);
  assert.equal((await api("/client/dashboard", active.token, null, 403)).message, expired);
  await runAccessReminders();
  const history = (await api(account, admin)).client.accessHistory;
  assert.ok(history.some(entry => entry.action === "Reactivated" && entry.note === "Offline reference 431"));
  assert.ok(history.some(entry => entry.action === "Expired"));
  const confirmation = { confirmation: "CL-0010" };
  const clientId = new mongoose.Types.ObjectId(id);
  await db.collection("contracts").insertOne({ clientId });
  await api(account, b.token, confirmation, 403, "DELETE");
  await api(account, admin, { confirmation: "CL-0011" }, 400, "DELETE");
  await api(account, admin, confirmation, 200, "DELETE");
  await api(account, admin, confirmation, 404, "DELETE");
  await api(account + "/records", admin, { category: "leads", title: "Late record", status: "Open" }, 404);
  assert.equal(await db.collection("users").countDocuments({ email: aEmail }), 0);
  for (const collection of ["clientrecords", "invoices", "contracts"]) {
    assert.equal(await db.collection(collection).countDocuments({ clientId }), 0);
  }
  await api("/client/dashboard", active.token, null, 401);
  await api("/client/dashboard", b.token);
});

import assert from "node:assert/strict";
import test from "node:test";
import AdminCredential from "../models/AdminCredential.js";
import jwt from "jsonwebtoken";
import { requireAdminRole } from "../middleware/roleAuth.js";

function responseMock() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test("admin middleware accepts only a signed admin session", async t => {
  const oldEmail = process.env.ADMIN_EMAIL;
  process.env.ADMIN_EMAIL = "admin@example.org";
  t.after(()=>{if(oldEmail) process.env.ADMIN_EMAIL=oldEmail; else delete process.env.ADMIN_EMAIL;});
  t.mock.method(AdminCredential,"findById",async()=>null);
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "test-session-secret";
  try {
    const req = {
      headers: {
        authorization: `Bearer ${jwt.sign({ role: "admin", email:process.env.ADMIN_EMAIL, version:0 }, process.env.JWT_SECRET)}`,
      },
    };
    const res = responseMock();
    let continued = false;

    requireAdminRole(req, res, () => { continued = true; });
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(continued, true);
    assert.equal(req.admin.role, "admin");
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});

test("client sessions cannot enter admin-protected routes", () => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "test-session-secret";
  try {
    const req = {
      headers: {
        authorization: `Bearer ${jwt.sign({ role: "client" }, process.env.JWT_SECRET)}`,
      },
    };
    const res = responseMock();
    let continued = false;

    requireAdminRole(req, res, () => {
      continued = true;
    });

    assert.equal(continued, false);
    assert.equal(res.statusCode, 403);
    assert.equal(res.body.message, "Admin access required.");
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});

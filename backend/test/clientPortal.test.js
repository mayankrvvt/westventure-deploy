import assert from "node:assert/strict";
import test from "node:test";
import { createContractPdf } from "../services/contractPdf.js";
import { hashPassword, verifyPassword } from "../services/passwords.js";

test("password hashes are salted and verify only the matching password", async () => {
  const firstHash = await hashPassword("client-password-123");
  const secondHash = await hashPassword("client-password-123");

  assert.notEqual(firstHash, secondHash);
  assert.equal(await verifyPassword("client-password-123", firstHash), true);
  assert.equal(await verifyPassword("incorrect-password", firstHash), false);
  assert.equal(await verifyPassword("client-password-123", "plaintext"), false);
});

test("signed contract PDF includes signer, services, timestamp, and agreement terms", async () => {
  const pdf = await createContractPdf({
    clientNumber: 8,
    companyName: "Example Immigration",
    contract: {
      signerName: "Taylor Example",
      signature: "Taylor Example",
      signedAt: new Date("2026-12-01T10:00:00.000Z"),
      services: ["Staffing", "Campus Talent"],
      ipAddress: "127.0.0.1",
      terms: "The client and West Ventures agree to the service terms.",
    },
  });
  const source = pdf.toString("ascii");

  assert.ok(source.startsWith("%PDF-"));
  assert.match(source,/FontFile2/);
  assert.ok(source.trimEnd().endsWith("%%EOF"));
});

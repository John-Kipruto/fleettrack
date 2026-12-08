import { test } from "node:test";
import assert from "node:assert/strict";
import { hash, verify, requireRole, token, actor } from "../src/common";
process.env.JWT_SECRET = "test-secret-at-least-thirty-two-characters";
test("salted password hashes", () => {
  const a = hash("password123");
  assert.notEqual(a, hash("password123"));
  assert.ok(verify("password123", a));
  assert.ok(!verify("wrong", a));
});
test("signed identity and role enforcement", () => {
  const a = { sub: "u", tenant: "t", role: "MEMBER" };
  assert.equal(actor("Bearer " + token(a)).tenant, "t");
  assert.throws(() => requireRole(a, "ADMIN"));
  assert.throws(() => actor("Bearer invalid"));
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { canAdvance, validCoordinates } from "../src/rules";
test("delivery state machine", () => {
  assert.equal(canAdvance("ASSIGNED", "DELIVERED"), false);
  assert.equal(canAdvance("ASSIGNED", "IN_TRANSIT"), true);
  assert.equal(canAdvance("DELIVERED", "IN_TRANSIT"), false);
});
test("coordinate bounds", () => {
  assert.equal(validCoordinates(-1.29, 36.82), true);
  assert.equal(validCoordinates(91, 0), false);
});

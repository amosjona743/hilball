import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createAccessToken,
  generateOpaqueToken,
  hashPassword,
  hashToken,
  verifyAccessToken,
  verifyPassword,
} from "./index";

describe("password hashing", () => {
  it("hashes and verifies passwords", async () => {
    const hash = await hashPassword("CorrectHorseBattery1!");
    assert.notEqual(hash, "CorrectHorseBattery1!");
    assert.equal(await verifyPassword("CorrectHorseBattery1!", hash), true);
    assert.equal(await verifyPassword("wrong-password", hash), false);
  });
});

describe("opaque tokens", () => {
  it("hashes tokens deterministically", () => {
    const token = generateOpaqueToken();
    assert.equal(hashToken(token), hashToken(token));
    assert.notEqual(hashToken(token), hashToken(generateOpaqueToken()));
  });
});

describe("access JWT", () => {
  it("round-trips valid tokens and rejects bad signatures", () => {
    const secret = "test-secret-at-least-32-chars-long!!";
    const { token } = createAccessToken(
      { sub: "user_1", email: "a@example.com", sid: "sess_1", isDemoAccount: true },
      secret,
    );
    const payload = verifyAccessToken(token, secret);
    assert.ok(payload);
    assert.equal(payload.sub, "user_1");
    assert.equal(payload.email, "a@example.com");
    assert.equal(verifyAccessToken(token, "other-secret-xxxxxxxxxxxxxxxxxxxx"), null);
  });
});

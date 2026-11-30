import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createAccessToken,
  hashToken,
  redactSecrets,
  verifyAccessToken,
} from "@hilball/security";

describe("security — secret handling", () => {
  it("redacts credentials before they can be logged", () => {
    const redacted = redactSecrets({
      authorization: "Bearer abc",
      apiKey: "k",
      DATABASE_URL: "postgresql://user:pass@db/hilball",
      safe: true,
    });
    assert.equal(redacted.authorization, "[REDACTED]");
    assert.equal(redacted.apiKey, "[REDACTED]");
    assert.equal(redacted.DATABASE_URL, "[REDACTED]");
    assert.equal(redacted.safe, true);
  });

  it("stores only hashed opaque tokens at rest", () => {
    const raw = "refresh-token-value-not-for-storage";
    const hashed = hashToken(raw);
    assert.notEqual(hashed, raw);
    assert.equal(hashed.length, 64);
    assert.match(hashed, /^[a-f0-9]+$/);
  });

  it("rejects JWT verified with the wrong secret", () => {
    const { token } = createAccessToken(
      {
        sub: "u1",
        email: "u@example.com",
        sid: "s1",
        isDemoAccount: true,
      },
      "correct-secret-at-least-32-chars!!!!",
    );
    assert.equal(
      verifyAccessToken(token, "wrong-secret-at-least-32-chars!!!!!!"),
      null,
    );
  });
});

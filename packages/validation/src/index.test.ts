import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  validateLoginInput,
  validatePassword,
  validateRegisterInput,
} from "./index";

describe("auth validation", () => {
  it("accepts a valid registration payload", () => {
    const result = validateRegisterInput({
      email: "Player@Example.com",
      password: "securePass1",
      displayName: "Player One",
      jurisdiction: "ug",
      dateOfBirth: "2000-01-15",
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.value.email, "player@example.com");
      assert.equal(result.value.jurisdiction, "UG");
      assert.equal(result.value.isDemoAccount, true);
    }
  });

  it("rejects weak passwords and invalid email", () => {
    const result = validateRegisterInput({ email: "nope", password: "short" });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.errors.some((e) => e.includes("email")));
      assert.ok(result.errors.some((e) => e.includes("password")));
    }
  });

  it("rejects real-money account creation while gated", () => {
    const result = validateRegisterInput({
      email: "a@example.com",
      password: "securePass1",
      isDemoAccount: false,
    });
    assert.equal(result.ok, false);
  });

  it("validates login input", () => {
    assert.equal(validateLoginInput({ email: "a@b.co", password: "x" }).ok, true);
    assert.equal(validateLoginInput({ email: "bad", password: "" }).ok, false);
  });

  it("requires letter and digit in password", () => {
    assert.equal(validatePassword("abcdefgh"), null);
    assert.equal(validatePassword("12345678"), null);
    assert.ok(validatePassword("abcd1234"));
  });
});

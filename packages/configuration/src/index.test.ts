import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "./index.js";

describe("loadConfig", () => {
  it("hard-disables real money regardless of env", () => {
    const config = loadConfig({
      NODE_ENV: "test",
      DATABASE_URL: "postgresql://test:test@localhost:5432/test",
      REDIS_URL: "redis://localhost:6379",
      DEMO_PLAY_ENABLED: "true",
      REAL_MONEY_ENABLED: "true",
      JWT_ACCESS_SECRET: "test-secret-at-least-32-chars-long!!",
    });
    assert.equal(config.realMoneyEnabled, false);
    assert.equal(config.demoPlayEnabled, true);
  });

  it("requires JWT secret in production", () => {
    assert.throws(
      () =>
        loadConfig({
          NODE_ENV: "production",
          DATABASE_URL: "postgresql://test:test@localhost:5432/test",
          REDIS_URL: "redis://localhost:6379",
        }),
      /JWT_ACCESS_SECRET/,
    );
  });

  it("defaults cookieSecure true in production when JWT is set", () => {
    const config = loadConfig({
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://test:test@localhost:5432/test",
      REDIS_URL: "redis://localhost:6379",
      JWT_ACCESS_SECRET: "prod-secret-at-least-32-characters!!",
    });
    assert.equal(config.cookieSecure, true);
    assert.equal(config.realMoneyEnabled, false);
  });
});

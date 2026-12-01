import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { adminHasPermission, AdminRole } from "@hilball/shared-types";

describe("admin RBAC matrix", () => {
  it("gives SUPER_ADMIN all shell permissions", () => {
    assert.equal(adminHasPermission(AdminRole.SUPER_ADMIN, "rounds:pause"), true);
    assert.equal(adminHasPermission(AdminRole.SUPER_ADMIN, "finance:read"), true);
    assert.equal(adminHasPermission(AdminRole.SUPER_ADMIN, "compliance:write"), true);
    assert.equal(adminHasPermission(AdminRole.SUPER_ADMIN, "users:read"), true);
    assert.equal(adminHasPermission(AdminRole.SUPER_ADMIN, "audit:read"), true);
    assert.equal(adminHasPermission(AdminRole.SUPER_ADMIN, "health:read"), true);
  });

  it("restricts FINANCE_READ from pausing rounds", () => {
    assert.equal(adminHasPermission(AdminRole.FINANCE_READ, "finance:read"), true);
    assert.equal(adminHasPermission(AdminRole.FINANCE_READ, "rounds:pause"), false);
  });

  it("allows OPERATIONS to pause but not finance read", () => {
    assert.equal(adminHasPermission(AdminRole.OPERATIONS, "rounds:pause"), true);
    assert.equal(adminHasPermission(AdminRole.OPERATIONS, "finance:read"), false);
  });
});

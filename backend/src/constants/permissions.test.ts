import {
  ALL_PERMISSION_KEYS,
  GRANTABLE_PERMISSION_KEYS,
  PERMISSION_CATALOG,
  PERMISSION_MODULES,
  PERMISSIONS,
  SYSTEM_ROLES,
} from "./permissions";

describe("permission catalog", () => {
  it("has unique keys", () => {
    expect(new Set(ALL_PERMISSION_KEYS).size).toBe(ALL_PERMISSION_KEYS.length);
  });

  it("keeps the PERMISSIONS constants and the catalog in sync", () => {
    expect([...Object.values(PERMISSIONS)].sort()).toEqual([...ALL_PERMISSION_KEYS].sort());
  });

  it("puts every permission in a known module", () => {
    for (const permission of PERMISSION_CATALOG) {
      expect(Object.keys(PERMISSION_MODULES)).toContain(permission.module);
    }
  });

  it("only lets super admin hold account and role management", () => {
    expect(GRANTABLE_PERMISSION_KEYS).not.toContain(PERMISSIONS.USERS_MANAGE);
    expect(GRANTABLE_PERMISSION_KEYS).not.toContain(PERMISSIONS.ROLES_MANAGE);
  });
});

describe("built-in roles", () => {
  const byKey = Object.fromEntries(SYSTEM_ROLES.map((role) => [role.key, role]));

  it("only reference permissions that exist", () => {
    for (const role of SYSTEM_ROLES) {
      for (const key of role.permissions) expect(ALL_PERMISSION_KEYS).toContain(key);
    }
  });

  it("gives SUPER_ADMIN everything", () => {
    expect(byKey.SUPER_ADMIN.permissions).toEqual(ALL_PERMISSION_KEYS);
  });

  it("keeps accounts, roles and configuration away from ADMIN", () => {
    expect(byKey.ADMIN.permissions).not.toContain(PERMISSIONS.USERS_MANAGE);
    expect(byKey.ADMIN.permissions).not.toContain(PERMISSIONS.ROLES_MANAGE);
    expect(byKey.ADMIN.permissions).not.toContain(PERMISSIONS.SETTINGS_MANAGE);
    expect(byKey.ADMIN.permissions).toContain(PERMISSIONS.PRODUCTS_MANAGE);
  });

  it("keeps STAFF read-mostly", () => {
    expect(byKey.STAFF.permissions).toContain(PERMISSIONS.PRODUCTS_STOCK);
    expect(byKey.STAFF.permissions).not.toContain(PERMISSIONS.PRODUCTS_MANAGE);
    expect(byKey.STAFF.permissions).not.toContain(PERMISSIONS.ORDERS_MANAGE);
  });
});

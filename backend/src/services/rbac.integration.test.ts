/**
 * Role / account rules against a real Postgres database.
 *
 * Opt-in: set TEST_DATABASE_URL to a throwaway database whose name contains "test" (a copy of
 * production with the migrations applied works; also set DB_SCHEMA when the tables live in one).
 * These tests create and delete rows and temporarily deactivate existing super admins, so they
 * refuse to run anywhere else.
 */
const testUrl = process.env.TEST_DATABASE_URL;
const safeTarget = Boolean(testUrl && /\/[^/]*test[^/]*$/i.test(testUrl.split("?")[0]));
const suite = safeTarget ? describe : describe.skip;

type ModelsModule = typeof import("../models");
type RoleService = typeof import("./admin-role.service");
type UserService = typeof import("./admin-user.service");
type AuditService = typeof import("./admin-audit.service");

const GOOD_PASSWORD = "Str0ng!Passw0rd";
const stamp = Date.now().toString(36);

suite("roles and accounts (database)", () => {
  let models: ModelsModule["models"];
  let sequelize: ModelsModule["sequelize"];
  let roles: RoleService;
  let users: UserService;
  let audit: AuditService;
  let roleIds: Record<string, string>;
  let actorId: string;
  let deactivatedSupers: string[] = [];
  const createdUserIds: string[] = [];
  const createdRoleIds: string[] = [];

  const makeUser = async (name: string, roleId: string) => {
    const user = await users.createAdminUser({
      username: `${name}-${stamp}`,
      email: `${name}-${stamp}@example.com`,
      roleId,
      password: GOOD_PASSWORD,
    });
    createdUserIds.push(user!.id);
    return user!;
  };

  beforeAll(async () => {
    process.env.DATABASE_URL = testUrl;
    const modelsModule = await import("../models");
    models = modelsModule.models;
    sequelize = modelsModule.sequelize;
    roles = await import("./admin-role.service");
    users = await import("./admin-user.service");
    audit = await import("./admin-audit.service");

    await roles.ensureSystemRoles();
    const system = await models.AdminRole.findAll({ where: { key: ["SUPER_ADMIN", "ADMIN", "STAFF"] } });
    roleIds = Object.fromEntries(system.map((r) => [r.key as string, r.id]));

    // Make the account created below the only active super admin
    const supers = await models.AdminUser.findAll({ where: { roleId: roleIds.SUPER_ADMIN, isActive: true } });
    deactivatedSupers = supers.map((u) => u.id);
    await models.AdminUser.update({ isActive: false }, { where: { id: deactivatedSupers } });
    actorId = (await makeUser("actor", roleIds.SUPER_ADMIN)).id;
  });

  afterAll(async () => {
    if (!safeTarget) return;
    await models.AdminAuditLog.destroy({ where: { actorName: `auditor-${stamp}` } });
    await models.AdminUser.destroy({ where: { id: createdUserIds } });
    await models.AdminRole.destroy({ where: { id: createdRoleIds } });
    await models.AdminUser.update({ isActive: true }, { where: { id: deactivatedSupers } });
    await sequelize.close();
  });

  it("seeds the built-in roles with the expected permissions", async () => {
    const list = await roles.listRoles();
    const byKey = Object.fromEntries(list.filter((r) => r.key).map((r) => [r.key as string, r]));
    expect(Object.keys(byKey).sort()).toEqual(["ADMIN", "STAFF", "SUPER_ADMIN"]);
    expect(byKey.SUPER_ADMIN.permissions).toContain("roles.manage");
    expect(byKey.ADMIN.permissions).not.toContain("users.manage");
    expect(byKey.STAFF.permissions).not.toContain("products.manage");
  });

  it("is safe to seed twice", async () => {
    await roles.ensureSystemRoles();
    const system = (await roles.listRoles()).filter((r) => r.isSystem);
    expect(system).toHaveLength(3);
  });

  it("creates, updates and deletes a custom role", async () => {
    const created = await roles.createRole({ name: `Thu ngân ${stamp}`, permissions: ["orders.view", "customers.view"] });
    createdRoleIds.push(created.id);
    expect(created.isSystem).toBe(false);

    const updated = await roles.updateRole(created.id, { name: `Thu ngân ${stamp}`, permissions: ["orders.view"] });
    expect(updated.permissions).toEqual(["orders.view"]);
    expect(await roles.getRolePermissions(created.id)).toEqual(["orders.view"]);

    await roles.deleteRole(created.id);
    expect(await models.AdminRole.findByPk(created.id)).toBeNull();
  });

  it("rejects bad role input", async () => {
    await expect(roles.createRole({ name: `X ${stamp}`, permissions: ["nope.view"] })).rejects.toMatchObject({ code: "UNKNOWN_PERMISSION" });
    await expect(roles.createRole({ name: `Y ${stamp}`, permissions: ["users.manage"] })).rejects.toMatchObject({ code: "PERMISSION_NOT_GRANTABLE" });
    await expect(roles.createRole({ name: "super admin", permissions: [] })).rejects.toMatchObject({ code: "ROLE_NAME_TAKEN" });
  });

  it("never removes permissions from Super Admin and never deletes built-in roles", async () => {
    const updated = await roles.updateRole(roleIds.SUPER_ADMIN, { name: "Super Admin", permissions: [] });
    expect(updated.permissions).toContain("roles.manage");
    await expect(roles.deleteRole(roleIds.STAFF)).rejects.toMatchObject({ code: "SYSTEM_ROLE" });
  });

  it("keeps a role that still has accounts", async () => {
    const role = await roles.createRole({ name: `Dùng chung ${stamp}`, permissions: ["orders.view"] });
    createdRoleIds.push(role.id);
    await makeUser("member", role.id);
    await expect(roles.deleteRole(role.id)).rejects.toMatchObject({ code: "ROLE_IN_USE" });
  });

  it("creates accounts that must change their temporary password", async () => {
    const user = await makeUser("newbie", roleIds.STAFF);
    expect(user.mustChangePassword).toBe(true);
    expect(user.role).toBe("STAFF");
  });

  it("validates new accounts", async () => {
    await expect(
      users.createAdminUser({ username: `weak-${stamp}`, email: `weak-${stamp}@example.com`, roleId: roleIds.STAFF, password: "weak" })
    ).rejects.toMatchObject({ code: "WEAK_PASSWORD" });
    await expect(
      users.createAdminUser({ username: `dup-${stamp}`, email: `ACTOR-${stamp}@example.com`, roleId: roleIds.STAFF, password: GOOD_PASSWORD })
    ).rejects.toMatchObject({ code: "EMAIL_TAKEN" });
  });

  it("changes an account's role and revokes its sessions", async () => {
    const user = await makeUser("mover", roleIds.STAFF);
    await models.AdminRefreshToken.create({ adminUserId: user.id, tokenHash: `hash-${stamp}`, expiresAt: new Date(Date.now() + 60_000) });

    const changed = await users.updateAdminUser(actorId, user.id, { roleId: roleIds.ADMIN });
    expect(changed?.roleId).toBe(roleIds.ADMIN);
    expect(changed?.role).toBe("ADMIN");
    expect(await models.AdminRefreshToken.count({ where: { adminUserId: user.id } })).toBe(0);
  });

  it("does not let an account change or lock itself", async () => {
    await expect(users.updateAdminUser(actorId, actorId, { isActive: false })).rejects.toMatchObject({ code: "SELF_MODIFY_FORBIDDEN" });
    await expect(users.resetAdminUserPassword(actorId, actorId, GOOD_PASSWORD)).rejects.toMatchObject({ code: "SELF_MODIFY_FORBIDDEN" });
  });

  it("always keeps one active super admin", async () => {
    // the actor is the only active super admin here, so a second admin cannot demote them
    const other = await makeUser("other-admin", roleIds.ADMIN);
    await expect(users.updateAdminUser(other.id, actorId, { isActive: false })).rejects.toMatchObject({ code: "LAST_SUPER_ADMIN" });
    await expect(users.updateAdminUser(other.id, actorId, { roleId: roleIds.ADMIN })).rejects.toMatchObject({ code: "LAST_SUPER_ADMIN" });
  });

  it("resets a password and asks for a new one at next login", async () => {
    const user = await makeUser("forgetful", roleIds.STAFF);
    await models.AdminUser.update({ mustChangePassword: false }, { where: { id: user.id } });
    await users.resetAdminUserPassword(actorId, user.id, "An0ther!Passw0rd");
    expect((await models.AdminUser.findByPk(user.id))?.mustChangePassword).toBe(true);
  });

  it("lists accounts by role with the role name", async () => {
    const list = await users.listAdminUsers({ roleId: roleIds.ADMIN });
    expect(list.items.length).toBeGreaterThan(0);
    for (const item of list.items) {
      expect((item as unknown as { adminRole: { name: string } }).adminRole.name).toBeTruthy();
    }
  });

  it("records audit entries and filters them", async () => {
    const req = { user: { userId: actorId, username: `auditor-${stamp}`, email: "a@example.com" }, ip: "127.0.0.1" } as never;
    await audit.recordAudit(req, { action: "user.lock", targetType: "user", targetId: "t1", targetLabel: `victim-${stamp}` });
    await audit.recordAudit(req, { action: "role.create", targetType: "role", targetLabel: `role-${stamp}`, details: { permissions: 3 } });

    const all = await audit.listAudit({ search: `auditor-${stamp}` });
    expect(all.pagination.total_items).toBe(2);
    // newest first
    expect(all.items[0].action).toBe("role.create");

    const usersOnly = await audit.listAudit({ search: `auditor-${stamp}`, action: "user" });
    expect(usersOnly.items.map((i) => i.action)).toEqual(["user.lock"]);
    const exact = await audit.listAudit({ search: `auditor-${stamp}`, action: "role.create" });
    expect(exact.items).toHaveLength(1);
  });

  it("never throws when the audit write fails", async () => {
    const req = { user: undefined, ip: undefined } as never;
    await expect(audit.recordAudit(req, { action: "user.lock", targetType: "user", targetLabel: "x".repeat(300) })).resolves.toBeUndefined();
  });
});

import type { Request, Response } from "express";

const resolvePermissions = jest.fn();
jest.mock("../services/admin-role.service", () => ({ resolvePermissions: (...args: unknown[]) => resolvePermissions(...args) }));

import { requirePermission } from "./auth.middleware";

function run(user: Request["user"], required: string[]) {
  const res = { statusCode: 200, body: undefined as unknown } as { statusCode: number; body: unknown; status: jest.Mock; json: jest.Mock };
  res.status = jest.fn((code: number) => {
    res.statusCode = code;
    return res;
  });
  res.json = jest.fn((body: unknown) => {
    res.body = body;
    return res;
  });
  const next = jest.fn();
  return requirePermission(...required)({ user } as Request, res as unknown as Response, next).then(() => ({ res, next }));
}

const user = { userId: "u1", email: "a@b.c", username: "a", role: "STAFF", roleId: "role-1" } as unknown as Request["user"];

beforeEach(() => resolvePermissions.mockReset());

describe("requirePermission", () => {
  it("rejects unauthenticated requests with 401", async () => {
    const { res, next } = await run(undefined, ["orders.view"]);
    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("passes when the role holds the permission", async () => {
    resolvePermissions.mockResolvedValue(["orders.view"]);
    const { next } = await run(user, ["orders.view"]);
    expect(next).toHaveBeenCalledTimes(1);
    expect(resolvePermissions).toHaveBeenCalledWith("role-1", "STAFF");
  });

  it("answers 403 when the permission is missing", async () => {
    resolvePermissions.mockResolvedValue(["orders.view"]);
    const { res, next } = await run(user, ["orders.manage"]);
    expect(res.statusCode).toBe(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("treats several permissions as any-of", async () => {
    resolvePermissions.mockResolvedValue(["news.manage"]);
    const { next } = await run(user, ["products.manage", "news.manage"]);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("fails closed when the lookup throws", async () => {
    resolvePermissions.mockRejectedValue(new Error("db down"));
    const { res, next } = await run(user, ["orders.view"]);
    expect(res.statusCode).toBe(500);
    expect(next).not.toHaveBeenCalled();
  });
});

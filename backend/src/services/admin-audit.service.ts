import { Request } from "express";
import { Op, WhereOptions } from "sequelize";
import { models } from "../models";
import { logger } from "@/utils/logger";

const { AdminAuditLog } = models;

export type AuditAction =
  | "user.create"
  | "user.change_role"
  | "user.lock"
  | "user.unlock"
  | "user.update"
  | "user.reset_password"
  | "role.create"
  | "role.update"
  | "role.delete";

export interface AuditEntry {
  action: AuditAction;
  targetType: "user" | "role";
  targetId?: string | null;
  targetLabel?: string | null;
  details?: Record<string, unknown>;
}

/**
 * Appends an entry for the signed-in admin. Auditing must never break the action it describes,
 * so failures are logged and swallowed.
 */
export async function recordAudit(req: Request, entry: AuditEntry): Promise<void> {
  try {
    await AdminAuditLog.create({
      actorId: req.user?.userId ?? null,
      actorName: req.user?.username || req.user?.email || "unknown",
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId ?? null,
      targetLabel: entry.targetLabel ?? null,
      details: entry.details ?? null,
      ip: req.ip ?? null,
    });
  } catch (error) {
    logger.error("Failed to record audit entry:", error);
  }
}

export interface AuditFilters {
  page?: string;
  limit?: string;
  action?: string;
  search?: string;
}

export async function listAudit(filters: AuditFilters) {
  const { page = "1", limit = "30", action, search } = filters;
  const pageNum = Math.max(parseInt(page) || 1, 1);
  const limitNum = Math.min(Math.max(parseInt(limit) || 30, 1), 100);

  const where: WhereOptions = {};
  // "user" matches every user.* action, a full key matches exactly
  if (action) (where as Record<string, unknown>)["action"] = action.includes(".") ? action : { [Op.like]: `${action}.%` };
  if (search?.trim()) {
    const like = { [Op.iLike]: `%${search.trim()}%` };
    Object.assign(where, { [Op.or]: [{ actorName: like }, { targetLabel: like }] });
  }

  const { rows, count } = await AdminAuditLog.findAndCountAll({
    where,
    order: [["createdAt", "DESC"]],
    limit: limitNum,
    offset: (pageNum - 1) * limitNum,
  });

  const totalPages = Math.ceil(count / limitNum);
  return {
    items: rows,
    pagination: { current_page: pageNum, per_page: limitNum, total_pages: totalPages, total_items: count, has_next: pageNum < totalPages, has_prev: pageNum > 1 },
  };
}

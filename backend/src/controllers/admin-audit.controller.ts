import { logger } from "@/utils/logger";
import { Request, Response } from "express";
import { ResponseHelper } from "../types/api";
import * as auditService from "../services/admin-audit.service";

export const listAuditLogs = async (req: Request, res: Response) => {
  try {
    const result = await auditService.listAudit(req.query);
    return res.status(200).json(ResponseHelper.paginated(result.items, result.pagination));
  } catch (err) {
    logger.error("list audit logs:", err);
    return res.status(500).json(ResponseHelper.error("Failed to list audit logs", "LIST_AUDIT_LOGS_ERROR"));
  }
};

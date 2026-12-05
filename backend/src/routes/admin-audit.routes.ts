/**
 * Audit trail of account and role changes — super admin only (users.manage).
 * Mounted at /api/admin/audit-logs
 */
import { Router } from "express";
import { listAuditLogs } from "../controllers/admin-audit.controller";
import { authenticateWithAutoRefresh, requirePermission } from "../middleware/auth.middleware";
import { PERMISSIONS } from "../constants/permissions";

const router = Router();

router.get("/", authenticateWithAutoRefresh, requirePermission(PERMISSIONS.USERS_MANAGE), listAuditLogs);

export default router;

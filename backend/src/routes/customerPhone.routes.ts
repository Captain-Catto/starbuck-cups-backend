import { Router } from "express";
import {
  getCustomerPhones,
  createCustomerPhone,
  updateCustomerPhone,
  deleteCustomerPhone,
  setMainPhone,
} from "../controllers/customerPhone.controller";
import { authenticateWithAutoRefresh, requirePermission } from "../middleware/auth.middleware";
import { syncCustomer } from "../middleware/auto-sync.middleware";
import { PERMISSIONS } from "../constants/permissions";

const router = Router();

// Authentication is applied per route. This router is mounted at /api/admin, so a router-level
// router.use(...) here would also run for every other /api/admin/* request that reaches it.
const auth = [authenticateWithAutoRefresh];

// Customer phone routes
router.get("/customers/:customerId/phones", ...auth, requirePermission(PERMISSIONS.CUSTOMERS_VIEW), getCustomerPhones);
router.post("/customers/:customerId/phones", ...auth, requirePermission(PERMISSIONS.CUSTOMERS_MANAGE), syncCustomer.update(), createCustomerPhone);
router.put("/phones/:phoneId", ...auth, requirePermission(PERMISSIONS.CUSTOMERS_MANAGE), syncCustomer.update(), updateCustomerPhone);
router.delete("/phones/:phoneId", ...auth, requirePermission(PERMISSIONS.CUSTOMERS_MANAGE), syncCustomer.update(), deleteCustomerPhone);
router.put("/phones/:phoneId/set-main", ...auth, requirePermission(PERMISSIONS.CUSTOMERS_MANAGE), syncCustomer.update(), setMainPhone);

export default router;

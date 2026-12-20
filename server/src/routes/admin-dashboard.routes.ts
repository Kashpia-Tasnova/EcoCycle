
import { Router } from "express";

import { getAdminDashboard } from "../controllers/admin-dashboard.controller.js";
import { createAuthMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

const { requireAuth, requireRole } = createAuthMiddleware();

// GET /api/admin/dashboard/stats
// Only authenticated Admin users can access dashboard statistics.
router.get(
  "/stats",
  requireAuth,
  requireRole("admin"),
  getAdminDashboard
);

export default router;

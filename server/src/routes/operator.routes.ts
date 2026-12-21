
import { Router } from "express";

import { createAuthMiddleware } from "../middleware/auth.middleware.js";

import {
  createOperator,
  deleteOperator,
  getAllOperators,
  updateOperator,
} from "../controllers/operator.controller.js";

import {
  getOperatorDashboard,
} from "../controllers/operator-dashboard.controller.js";

const router = Router();

const { requireAuth, requireRole } = createAuthMiddleware();

// Operator dashboard
router.get(
  "/dashboard",
  requireAuth,
  requireRole("operator"),
  getOperatorDashboard
);

// Admin: operator management
router.get("/", requireAuth, requireRole("admin"), getAllOperators);

router.post("/", requireAuth, requireRole("admin"), createOperator);

router.patch("/:id", requireAuth, requireRole("admin"), updateOperator);

router.delete("/:id", requireAuth, requireRole("admin"), deleteOperator);

export default router;

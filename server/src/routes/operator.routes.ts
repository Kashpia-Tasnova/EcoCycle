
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

import {
  getMyAssignedRequests,
  getMyAssignedRequestById,
  scheduleAssignedRequest,
  recordAssignedRequestCollection,
  processAssignedRequestRecycling,
} from "../controllers/operator-requests.controller.js";

const router = Router();

const { requireAuth, requireRole } = createAuthMiddleware();

// -----------------------------------------------------------------------------
// OPERATOR DASHBOARD
// -----------------------------------------------------------------------------

router.get(
  "/dashboard",
  requireAuth,
  requireRole("operator"),
  getOperatorDashboard
);

// -----------------------------------------------------------------------------
// OPERATOR: ASSIGNED REQUESTS
// -----------------------------------------------------------------------------

router.get(
  "/requests",
  requireAuth,
  requireRole("operator"),
  getMyAssignedRequests
);

router.get(
  "/requests/:id",
  requireAuth,
  requireRole("operator"),
  getMyAssignedRequestById
);

// Schedule or reschedule a pickup.
router.patch(
  "/requests/:id/schedule",
  requireAuth,
  requireRole("operator"),
  scheduleAssignedRequest
);

// Record actual collected weights.
router.patch(
  "/requests/:id/collect",
  requireAuth,
  requireRole("operator"),
  recordAssignedRequestCollection
);

// Process recycling after customer payment.
router.patch(
  "/requests/:id/process-recycling",
  requireAuth,
  requireRole("operator"),
  processAssignedRequestRecycling
);

// -----------------------------------------------------------------------------
// ADMIN: OPERATOR MANAGEMENT
// -----------------------------------------------------------------------------

router.get(
  "/",
  requireAuth,
  requireRole("admin"),
  getAllOperators
);

router.post(
  "/",
  requireAuth,
  requireRole("admin"),
  createOperator
);

router.patch(
  "/:id",
  requireAuth,
  requireRole("admin"),
  updateOperator
);

router.delete(
  "/:id",
  requireAuth,
  requireRole("admin"),
  deleteOperator
);

export default router;

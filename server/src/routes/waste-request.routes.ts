
import { Router } from "express";

import {
  createWasteRequest,
  getMyWasteRequestById,
  getMyWasteRequests,
  getAllWasteRequests,
  getWasteRequestByIdForAdmin,
  approveWasteRequest,
  reassignWasteRequestOperator,
  rejectWasteRequest,
} from "../controllers/waste-request.controller.js";

import { createAuthMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

const { requireAuth, requireRole } = createAuthMiddleware();

// All waste request routes require authentication.
router.use(requireAuth);

// -----------------------------------------------------------------------------
// CUSTOMER ROUTES
// -----------------------------------------------------------------------------

router.post(
  "/",
  requireRole("customer"),
  createWasteRequest
);

router.get(
  "/",
  requireRole("customer"),
  getMyWasteRequests
);

router.get(
  "/:id",
  requireRole("customer"),
  getMyWasteRequestById
);

// -----------------------------------------------------------------------------
// ADMIN ROUTES
// -----------------------------------------------------------------------------

router.get(
  "/admin/all",
  requireRole("admin"),
  getAllWasteRequests
);

router.get(
  "/admin/:id",
  requireRole("admin"),
  getWasteRequestByIdForAdmin
);

router.patch(
  "/admin/:id/approve",
  requireRole("admin"),
  approveWasteRequest
);

router.patch(
  "/admin/:id/reassign",
  requireRole("admin"),
  reassignWasteRequestOperator
);

router.patch(
  "/admin/:id/reject",
  requireRole("admin"),
  rejectWasteRequest
);

export default router;

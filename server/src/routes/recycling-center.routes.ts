
import { Router } from "express";

import {
  createRecyclingCenter,
  deleteRecyclingCenter,
  getActiveRecyclingCenters,
  getAllRecyclingCenters,
  updateRecyclingCenter,
} from "../controllers/recycling-center.controller.js";

import { createAuthMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

const { requireAuth, requireRole } = createAuthMiddleware();

// Public: retrieve active recycling centers.
router.get("/active", getActiveRecyclingCenters);

// Admin: retrieve all recycling centers.
router.get(
  "/",
  requireAuth,
  requireRole("admin"),
  getAllRecyclingCenters
);

// Admin: create a recycling center.
router.post(
  "/",
  requireAuth,
  requireRole("admin"),
  createRecyclingCenter
);

// Admin: update recycling center information or status.
router.patch(
  "/:id",
  requireAuth,
  requireRole("admin"),
  updateRecyclingCenter
);

// Admin: delete an unused recycling center.
router.delete(
  "/:id",
  requireAuth,
  requireRole("admin"),
  deleteRecyclingCenter
);

export default router;

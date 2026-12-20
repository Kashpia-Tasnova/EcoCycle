import { Router } from "express";

import {
  createServiceArea,
  deleteServiceArea,
  getActiveServiceAreas,
  getAllServiceAreas,
  updateServiceArea,
} from "../controllers/service-area.controller.js";

import { createAuthMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

const { requireAuth, requireRole } = createAuthMiddleware();

// Public: active areas for customer pickup requests.
router.get("/active", getActiveServiceAreas);

// Admin: list all service areas.
router.get(
  "/",
  requireAuth,
  requireRole("admin"),
  getAllServiceAreas
);

// Admin: create a service area.
router.post(
  "/",
  requireAuth,
  requireRole("admin"),
  createServiceArea
);

// Admin: update a service area.
router.patch(
  "/:id",
  requireAuth,
  requireRole("admin"),
  updateServiceArea
);

// Admin: delete an unused service area.
router.delete(
  "/:id",
  requireAuth,
  requireRole("admin"),
  deleteServiceArea
);

export default router;
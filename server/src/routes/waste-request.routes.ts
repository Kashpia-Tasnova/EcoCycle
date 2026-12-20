
import { Router } from "express";

import {
  createWasteRequest,
  getMyWasteRequestById,
  getMyWasteRequests,
} from "../controllers/waste-request.controller.js";

import { createAuthMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

const { requireAuth, requireRole } = createAuthMiddleware();

router.use(requireAuth, requireRole("CUSTOMER"));

// POST /api/waste-requests
router.post("/", createWasteRequest);

// GET /api/waste-requests
router.get("/", getMyWasteRequests);

// GET /api/waste-requests/:id
router.get("/:id", getMyWasteRequestById);

export default router;

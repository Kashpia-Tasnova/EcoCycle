import { Router } from "express";
import { createAuthMiddleware } from "../middleware/auth.middleware.js";
import {
  createOperator,
  deleteOperator,
  getAllOperators,
  updateOperator,
} from "../controllers/operator.controller.js";

const router = Router();

const { requireAuth, requireRole } = createAuthMiddleware();

// Get all operators
router.get("/", requireAuth, requireRole("admin"), getAllOperators);

// Create a new operator
router.post("/", requireAuth, requireRole("admin"), createOperator);

// Update operator details or active status
router.patch("/:id", requireAuth, requireRole("admin"), updateOperator);

// Delete an operator if they have no assigned waste requests
router.delete("/:id", requireAuth, requireRole("admin"), deleteOperator);

export default router;
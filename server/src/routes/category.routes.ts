import { Router } from "express";

import {
  createCategory,
  deleteCategory,
  getAllCategories,
  getCategories,
  getCategoryById,
  updateCategory,
} from "../controllers/category.controller.js";

import { createAuthMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

const { requireAuth, requireRole } = createAuthMiddleware();

// Public: retrieve active categories.
router.get("/", getCategories);

// Admin: retrieve all categories, including inactive ones.
router.get(
  "/admin/all",
  requireAuth,
  requireRole("admin"),
  getAllCategories
);

// Admin: create a category.
router.post(
  "/",
  requireAuth,
  requireRole("admin"),
  createCategory
);

// Admin: update a category.
router.patch(
  "/:id",
  requireAuth,
  requireRole("admin"),
  updateCategory
);

// Admin: delete an unused category.
router.delete(
  "/:id",
  requireAuth,
  requireRole("admin"),
  deleteCategory
);

// Public: retrieve one active category.
router.get("/:id", getCategoryById);

export default router;
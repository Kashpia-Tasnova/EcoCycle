import { Router } from "express";

import {
  getCategories,
  getCategoryById,
} from "../controllers/category.controller.js";

const router = Router();

// GET /api/categories
// Retrieve all active categories
router.get("/", getCategories);

// GET /api/categories/:id
// Retrieve one active category
router.get("/:id", getCategoryById);

export default router;
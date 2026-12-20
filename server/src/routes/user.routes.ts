
import { Router, type Request, type Response } from "express";

import { createAuthMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

const { requireAuth } = createAuthMiddleware();

// GET /api/users/me
// Retrieve the currently authenticated user's information.
router.get(
  "/me",
  requireAuth,
  (req: Request, res: Response): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "User profile retrieved successfully.",
      data: {
        id: req.user.id,
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone,
        role: req.user.role,
        image: req.user.image,
      },
    });
  }
);

export default router;

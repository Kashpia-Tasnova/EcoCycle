
import { Router } from "express";

import { createAuthMiddleware } from "../middleware/auth.middleware.js";

import {
  getMyNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} from "../controllers/notification.controller.js";

const router = Router();

const { requireAuth } = createAuthMiddleware();

// All notification endpoints require authentication.
router.use(requireAuth);

// GET /api/notifications
router.get("/", getMyNotifications);

// PATCH /api/notifications/read-all
router.patch("/read-all", markAllNotificationsAsRead);

// PATCH /api/notifications/:id/read
router.patch("/:id/read", markNotificationAsRead);

// DELETE /api/notifications/:id
router.delete("/:id", deleteNotification);

export default router;

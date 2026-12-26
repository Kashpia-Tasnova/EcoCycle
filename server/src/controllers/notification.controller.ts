
import type { Request, Response } from "express";
import { ObjectId } from "mongodb";

import { getNotificationCollection } from "../repositories/notification.repository.js";

// -----------------------------------------------------------------------------
// GET MY NOTIFICATIONS
// -----------------------------------------------------------------------------

export const getMyNotifications = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const unreadOnly = req.query.unread === "true";

    const requestedLimit = Number(req.query.limit || 30);

    const limit = Number.isFinite(requestedLimit)
      ? Math.min(Math.max(Math.floor(requestedLimit), 1), 100)
      : 30;

    const filter = {
      recipientId: userId,
      ...(unreadOnly && { isRead: false }),
    };

    const collection = getNotificationCollection();

    const [notifications, unreadCount, totalCount] =
      await Promise.all([
        collection
          .find(filter)
          .sort({ createdAt: -1 })
          .limit(limit)
          .toArray(),

        collection.countDocuments({
          recipientId: userId,
          isRead: false,
        }),

        collection.countDocuments({
          recipientId: userId,
        }),
      ]);

    res.status(200).json({
      success: true,
      message: "Notifications retrieved successfully.",
      notifications,
      unreadCount,
      totalCount,
    });
  } catch (error) {
    console.error("Get notifications error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve notifications.",
    });
  }
};

// -----------------------------------------------------------------------------
// MARK ONE NOTIFICATION AS READ
// -----------------------------------------------------------------------------

export const markNotificationAsRead = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId : undefined;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    if (!id || !ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "A valid notification ID is required.",
      });
      return;
    }

    const result = await getNotificationCollection().updateOne(
      {
        _id: new ObjectId(id),
        recipientId: userId,
      },
      {
        $set: {
          isRead: true,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Notification marked as read.",
    });
  } catch (error) {
    console.error("Mark notification as read error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update notification.",
    });
  }
};

// -----------------------------------------------------------------------------
// MARK ALL NOTIFICATIONS AS READ
// -----------------------------------------------------------------------------

export const markAllNotificationsAsRead = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const result = await getNotificationCollection().updateMany(
      {
        recipientId: userId,
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          updatedAt: new Date(),
        },
      }
    );

    res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    console.error("Mark all notifications as read error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update notifications.",
    });
  }
};

// -----------------------------------------------------------------------------
// DELETE ONE NOTIFICATION
// -----------------------------------------------------------------------------

export const deleteNotification = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId : undefined;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    if (!id || !ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "A valid notification ID is required.",
      });
      return;
    }

    const result = await getNotificationCollection().deleteOne({
      _id: new ObjectId(id),
      recipientId: userId,
    });

    if (result.deletedCount === 0) {
      res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Notification deleted successfully.",
    });
  } catch (error) {
    console.error("Delete notification error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete notification.",
    });
  }
};

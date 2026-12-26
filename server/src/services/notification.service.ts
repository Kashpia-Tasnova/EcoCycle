
import { ObjectId } from "mongodb";

import { getDB } from "../config/db.js";
import { getNotificationCollection } from "../repositories/notification.repository.js";

import type {
  Notification,
  NotificationRole,
  NotificationType,
} from "../types/notification.types.js";

interface CreateNotificationInput {
  recipientId: string;
  recipientRole: NotificationRole;
  type: NotificationType;
  title: string;
  message: string;
  link: string;
  metadata?: Record<string, unknown>;
  eventKey?: string;
}

interface AdminUser {
  _id: ObjectId | string;
  role?: string;
}

export const createNotification = async (
  input: CreateNotificationInput
): Promise<void> => {
  try {
    if (!input.recipientId) {
      return;
    }

    const now = new Date();

    const notification: Notification = {
      recipientId: input.recipientId,
      recipientRole: input.recipientRole,
      type: input.type,
      title: input.title,
      message: input.message,
      link: input.link,
      isRead: false,
      createdAt: now,
      updatedAt: now,
      ...(input.metadata && {
        metadata: input.metadata,
      }),
      ...(input.eventKey && {
        eventKey: input.eventKey,
      }),
    };

    const collection = getNotificationCollection();

    if (input.eventKey) {
      await collection.updateOne(
        {
          recipientId: input.recipientId,
          eventKey: input.eventKey,
        },
        {
          $setOnInsert: notification,
        },
        {
          upsert: true,
        }
      );

      return;
    }

    await collection.insertOne(notification);
  } catch (error) {
    console.error("Create notification error:", error);
  }
};

export const notifyAdmins = async (
  input: Omit<
    CreateNotificationInput,
    "recipientId" | "recipientRole"
  >
): Promise<void> => {
  try {
    const admins = await getDB()
      .collection<AdminUser>("user")
      .find({
        role: "admin",
      })
      .toArray();

    await Promise.all(
      admins.map((admin) =>
        createNotification({
          ...input,
          recipientId: String(admin._id),
          recipientRole: "admin",
        })
      )
    );
  } catch (error) {
    console.error("Notify admins error:", error);
  }
};

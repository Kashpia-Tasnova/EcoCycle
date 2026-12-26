
import { Collection } from "mongodb";

import { getDB } from "../config/db.js";
import type { Notification } from "../types/notification.types.js";

export const getNotificationCollection =
  (): Collection<Notification> => {
    return getDB().collection<Notification>("notifications");
  };

export const createNotificationIndexes = async (): Promise<void> => {
  const collection = getNotificationCollection();

  await collection.createIndex({
    recipientId: 1,
    createdAt: -1,
  });

  await collection.createIndex({
    recipientId: 1,
    isRead: 1,
  });

  // Prevent duplicate events for the same recipient,
  // while allowing different recipients to receive the same event.
  await collection.createIndex(
    {
      recipientId: 1,
      eventKey: 1,
    },
    {
      unique: true,
      partialFilterExpression: {
        eventKey: { $exists: true },
      },
    }
  );
};

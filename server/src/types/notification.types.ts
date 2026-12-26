
import { ObjectId } from "mongodb";

export type NotificationRole =
  | "admin"
  | "operator"
  | "customer";

export type NotificationType =
  | "REQUEST_CREATED"
  | "REQUEST_APPROVED"
  | "REQUEST_REJECTED"
  | "REQUEST_ASSIGNED"
  | "REQUEST_REASSIGNED"
  | "REQUEST_SCHEDULED"
  | "REQUEST_COLLECTED"
  | "RECYCLING_COMPLETED"
  | "PAYMENT_SUCCESS"
  | "PAYMENT_FAILED"
  | "PAYMENT_EXPIRED";

export interface Notification {
  _id?: ObjectId;

  recipientId: string;
  recipientRole: NotificationRole;

  type: NotificationType;

  title: string;
  message: string;
  link: string;

  isRead: boolean;

  metadata?: Record<string, unknown>;

  // Used to prevent duplicate notifications for the same event.
  eventKey?: string;

  createdAt: Date;
  updatedAt: Date;
}

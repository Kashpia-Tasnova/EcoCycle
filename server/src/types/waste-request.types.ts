
import { ObjectId } from "mongodb";

export type WasteRequestStatus =
  | "REQUESTED"
  | "APPROVED"
  | "SCHEDULED"
  | "COLLECTED"
  | "AWAITING_PAYMENT"
  | "PAID"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED";

export type PaymentStatus =
  | "UNPAID"
  | "PENDING"
  | "PAID"
  | "FAILED";

export interface WasteRequest {
  _id?: ObjectId;

  customerId: string;

  categoryId: ObjectId;
  categoryName: string;

  estimatedWeightKg: number;
  estimatedFee: number;

  address: {
    street: string;
    area: string;
    city: string;
    postalCode?: string;
    additionalDetails?: string;
  };

  preferredDate: Date;
  preferredTimeSlot: string;

  description?: string;

  imageUrl?: string;

  status: WasteRequestStatus;
  paymentStatus: PaymentStatus;

  operatorId?: string;

  actualWeightKg?: number;
  finalFee?: number;

  rejectionReason?: string;
  cancellationReason?: string;

  createdAt: Date;
  updatedAt: Date;
}

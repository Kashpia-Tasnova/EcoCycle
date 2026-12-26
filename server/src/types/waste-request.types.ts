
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

export type RecyclingStatus =
  | "PENDING"
  | "PROCESSED";

export interface WasteRequestItem {
  categoryId: ObjectId;
  categoryName: string;
  estimatedWeightKg: number;
  unitPrice: number;
  estimatedFee: number;

  actualWeightKg?: number;
  finalFee?: number;

  recyclableWeightKg?: number;
  nonRecyclableWeightKg?: number;
  recyclingStatus?: RecyclingStatus;

  description?: string;

  // Customer waste images
  imageUrl?: string;
  imageUrls?: string[];
}

export interface WasteRequestAddress {
  street: string;
  area: string;
  city: string;
  postalCode?: string;
  additionalDetails?: string;
}

export interface WasteRequest {
  _id?: ObjectId;
  requestNumber?: string;

  customerId: string;

  // Multi-category request items
  items?: WasteRequestItem[];

  // Legacy single-category fields
  categoryId?: ObjectId;
  categoryName?: string;
  estimatedWeightKg?: number;
  estimatedFee?: number;

  // Actual collection and final billing
  actualWeightKg?: number;
  finalFee?: number;

  // Pickup address and preferences
  address: WasteRequestAddress;
  preferredDate: Date;
  preferredTimeSlot: string;

  description?: string;
  imageUrl?: string;

  // Request workflow
  status: WasteRequestStatus;
  paymentStatus: PaymentStatus;

  // Operator assignment
  operatorId?: string;

  // Scheduling
  scheduledDate?: Date;
  scheduledTimeSlot?: string;

  // Collection
  collectionDate?: Date;
  collectionNotes?: string;
  collectionProofImageUrl?: string;
  collectionProofImageUrls?: string[];

  // Rejection and cancellation
  rejectionReason?: string;
  cancellationReason?: string;

  // Recycling
  recyclingCenterId?: ObjectId;
  recyclingNotes?: string;

  createdAt: Date;
  updatedAt: Date;
}

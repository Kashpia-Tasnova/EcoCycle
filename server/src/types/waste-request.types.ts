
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

/**
 * Each waste category included in a collection request.
 * Prices are saved when the customer submits the request
 * so future category price changes do not affect existing requests.
 */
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
  imageUrl?: string;
}

/**
 * Customer pickup address.
 */
export interface WasteRequestAddress {
  street: string;
  area: string;
  city: string;
  postalCode?: string;
  additionalDetails?: string;
}

/**
 * Waste collection request.
 *
 * New requests will support multiple categories through items.
 * Legacy single-category fields remain optional for compatibility
 * with requests created before the multi-category update.
 */
export interface WasteRequest {
  _id?: ObjectId;

  requestNumber?: string;

  customerId: string;

  // New multi-category structure.
  items?: WasteRequestItem[];

  // Legacy single-category fields.
  categoryId?: ObjectId;
  categoryName?: string;
  estimatedWeightKg?: number;
  estimatedFee?: number;
  actualWeightKg?: number;
  finalFee?: number;

  address: WasteRequestAddress;

  preferredDate: Date;
  preferredTimeSlot: string;

  description?: string;
  imageUrl?: string;

  status: WasteRequestStatus;
  paymentStatus: PaymentStatus;

  operatorId?: string;

  scheduledDate?: Date;
  collectionDate?: Date;

  rejectionReason?: string;
  cancellationReason?: string;

  collectionNotes?: string;
  collectionProofImageUrl?: string;

  recyclingCenterId?: ObjectId;
  recyclingNotes?: string;

  createdAt: Date;
  updatedAt: Date;
}

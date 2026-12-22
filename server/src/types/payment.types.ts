
import { ObjectId } from "mongodb";

export type PaymentRecordStatus =
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "CANCELLED";

export interface PaymentRecord {
  _id?: ObjectId;
  requestId: ObjectId;
  requestNumber: string;
  customerId: string;

  amount: number;
  currency: "usd";

  status: PaymentRecordStatus;

  stripeCheckoutSessionId: string;
  stripePaymentIntentId?: string;
  stripeCustomerId?: string;

  paymentMethod?: string;
  transactionId?: string;

  failureReason?: string;

  createdAt: Date;
  updatedAt: Date;
  paidAt?: Date;
}

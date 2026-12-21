import type { ObjectId } from "mongodb";

export interface Operator {
  _id: ObjectId;
  name: string;
  email: string;
  emailVerified?: boolean;
  phone?: string;
  image?: string | null;
  imagePublicId?: string;
  role: "operator";
  isActive: boolean;
  serviceAreaIds?: ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateOperatorInput {
  name: string;
  email: string;
  password: string;
  phone?: string;
  serviceAreaIds?: string[];
}

export interface UpdateOperatorInput {
  name?: string;
  phone?: string;
  isActive?: boolean;
  serviceAreaIds?: string[];
}
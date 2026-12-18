import { ObjectId } from "mongodb";

export interface Category {
  _id?: ObjectId;

  name: string;

  description: string;

  image: string;

  acceptedWaste: string[];

  pricePerKg?: number;

  isActive: boolean;

  createdAt: Date;

  updatedAt: Date;
}
import { ObjectId } from "mongodb";

export interface ServiceArea {
  _id?: ObjectId;
  name: string;
  city: string;
  district: string;
  description?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

import { ObjectId } from "mongodb";

export interface RecyclingCenter {
  _id?: ObjectId;
  name: string;
  address: string;
  city: string;
  district: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  acceptedMaterials: string[];
  description?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

import { ObjectId } from "mongodb";

import { getDB } from "../config/db.js";
import type { Operator } from "../types/operator.types.js";

export const getOperatorCollection = () => {
  return getDB().collection<Operator>("user");
};

export const getAllOperators = async () => {
  return getOperatorCollection()
    .find({ role: "operator" })
    .sort({ createdAt: -1 })
    .toArray();
};

export const getOperatorById = async (id: string) => {
  if (!ObjectId.isValid(id)) {
    return null;
  }

  return getOperatorCollection().findOne({
    _id: new ObjectId(id),
    role: "operator",
  });
};

export const getOperatorByEmail = async (email: string) => {
  return getOperatorCollection().findOne({
    email: email.trim().toLowerCase(),
  });
};

export const updateOperatorById = async (
  id: string,
  updates: Partial<
    Pick<
      Operator,
      "name" | "phone" | "isActive" | "serviceAreaIds"
    >
  >
) => {
  if (!ObjectId.isValid(id)) {
    return null;
  }

  const result = await getOperatorCollection().updateOne(
    {
      _id: new ObjectId(id),
      role: "operator",
    },
    {
      $set: {
        ...updates,
        updatedAt: new Date(),
      },
    }
  );

  return result;
};

export const deleteOperatorById = async (id: string) => {
  if (!ObjectId.isValid(id)) {
    return null;
  }

  return getOperatorCollection().deleteOne({
    _id: new ObjectId(id),
    role: "operator",
  });
};
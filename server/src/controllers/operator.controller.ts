
import type { Request, Response } from "express";
import { ObjectId } from "mongodb";
import { hashPassword } from "better-auth/crypto";

import { getDB } from "../config/db.js";
import { createAuth } from "../config/auth.js";
import {
  getOperatorCollection,
  getOperatorByEmail,
} from "../repositories/operator.repository.js";
import { getServiceAreaCollection } from "../repositories/service-area.repository.js";

const getString = (value: unknown): string => {
  return typeof value === "string" ? value.trim() : "";
};

const parseServiceAreaIds = (
  value: unknown
): { valid: true; ids: ObjectId[] } | { valid: false } => {
  if (!Array.isArray(value)) {
    return { valid: false };
  }

  const ids: ObjectId[] = [];
  const seen = new Set<string>();

  for (const item of value) {
    if (typeof item !== "string" || !ObjectId.isValid(item)) {
      return { valid: false };
    }

    const normalizedId = item.toLowerCase();

    if (!seen.has(normalizedId)) {
      seen.add(normalizedId);
      ids.push(new ObjectId(item));
    }
  }

  return { valid: true, ids };
};

const validateActiveServiceAreas = async (
  ids: ObjectId[]
): Promise<boolean> => {
  if (ids.length === 0) return true;

  const areas = await getServiceAreaCollection()
    .find({
      _id: { $in: ids },
      isActive: true,
    })
    .project({ _id: 1 })
    .toArray();

  return areas.length === ids.length;
};

const getServiceAreaDetails = async (ids: ObjectId[] = []) => {
  if (ids.length === 0) return [];

  const areas = await getServiceAreaCollection()
    .find({ _id: { $in: ids } })
    .project({ _id: 1, name: 1, city: 1, district: 1 })
    .toArray();

  return areas.map((area) => ({
    id: area._id.toString(),
    name: area.name,
    city: area.city,
    district: area.district,
  }));
};

// -----------------------------------------------------------------------------
// ADMIN: RETRIEVE ALL OPERATORS
// -----------------------------------------------------------------------------

export const getAllOperators = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const operators = await getOperatorCollection()
      .find({ role: "operator" })
      .sort({ createdAt: -1 })
      .toArray();

    const safeOperators = await Promise.all(
      operators.map(async (operator) => {
        const serviceAreaIds = operator.serviceAreaIds ?? [];
        const serviceAreas = await getServiceAreaDetails(serviceAreaIds);

        return {
          id: operator._id.toString(),
          name: operator.name,
          email: operator.email,
          phone: operator.phone ?? "",
          image: operator.image ?? null,
          isActive: operator.isActive !== false,
          serviceAreaIds: serviceAreaIds.map((id) => id.toString()),
          serviceAreas,
          createdAt: operator.createdAt,
          updatedAt: operator.updatedAt,
        };
      })
    );

    res.status(200).json({
      success: true,
      message: "Operators retrieved successfully.",
      data: safeOperators,
    });
  } catch (error) {
    console.error("Get operators error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve operators.",
    });
  }
};

// -----------------------------------------------------------------------------
// ADMIN: CREATE A NEW OPERATOR USING BETTER AUTH
// -----------------------------------------------------------------------------

export const createOperator = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const name = getString(req.body?.name);
    const email = getString(req.body?.email).toLowerCase();
    const password =
      typeof req.body?.password === "string"
        ? req.body.password
        : "";
    const phone = getString(req.body?.phone);

    if (!name || !email || !password) {
      res.status(400).json({
        success: false,
        message: "Name, email, and password are required.",
      });
      return;
    }

    if (name.length > 100 || email.length > 254 || phone.length > 30) {
      res.status(400).json({
        success: false,
        message: "One or more fields exceed the allowed length.",
      });
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
      return;
    }

    if (password.length < 8) {
      res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
      return;
    }

    if (password.length > 128) {
      res.status(400).json({
        success: false,
        message: "Password cannot exceed 128 characters.",
      });
      return;
    }

    if (!Array.isArray(req.body?.serviceAreaIds)) {
      res.status(400).json({
        success: false,
        message: "Please select the operator's service areas.",
      });
      return;
    }

    const parsedAreas = parseServiceAreaIds(req.body.serviceAreaIds);

    if (!parsedAreas.valid) {
      res.status(400).json({
        success: false,
        message: "One or more selected service areas are invalid.",
      });
      return;
    }

    const validAreas = await validateActiveServiceAreas(parsedAreas.ids);

    if (!validAreas) {
      res.status(400).json({
        success: false,
        message:
          "One or more selected service areas do not exist or are inactive. Refresh the service areas and try again.",
      });
      return;
    }

    const existingOperator = await getOperatorByEmail(email);

    if (existingOperator) {
      res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
      return;
    }

    const db = getDB();
    const auth = createAuth(db);

    const result = await auth.api.signUpEmail({
      body: {
        name,
        email,
        password,
        ...(phone ? { phone } : {}),
      },
    });

    if (!ObjectId.isValid(result.user.id)) {
      res.status(500).json({
        success: false,
        message:
          "The account was created, but its user ID could not be verified. Please check the user collection.",
      });
      return;
    }

    const userId = new ObjectId(result.user.id);

    const updateResult = await db.collection("user").updateOne(
      {
        _id: userId,
        email,
      },
      {
        $set: {
          role: "operator",
          isActive: true,
          serviceAreaIds: parsedAreas.ids,
          updatedAt: new Date(),
        },
      }
    );

    if (updateResult.matchedCount !== 1) {
      console.error(
        "Operator account created, but role or service area assignment failed:",
        result.user.id
      );

      res.status(500).json({
        success: false,
        message:
          "The account was created, but Operator permissions or service areas could not be assigned. Please check the user collection before retrying.",
      });
      return;
    }

    const operator = await db.collection("user").findOne({
      _id: userId,
    });

    const serviceAreas = await getServiceAreaDetails(parsedAreas.ids);

    res.status(201).json({
      success: true,
      message: "Operator created successfully.",
      data: {
        id: result.user.id,
        name: operator?.name ?? name,
        email: operator?.email ?? email,
        phone: operator?.phone ?? phone,
        image: operator?.image ?? null,
        isActive: true,
        role: "operator",
        serviceAreaIds: parsedAreas.ids.map((id) => id.toString()),
        serviceAreas,
        createdAt: operator?.createdAt ?? new Date(),
      },
    });
  } catch (error) {
    console.error("Create operator error:", error);

    const message = error instanceof Error ? error.message : "";

    if (
      message.toLowerCase().includes("already exists") ||
      message.toLowerCase().includes("unique")
    ) {
      res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Failed to create operator.",
    });
  }
};

// -----------------------------------------------------------------------------
// ADMIN: UPDATE OPERATOR INFORMATION, PASSWORD, ACTIVE STATUS, OR SERVICE AREAS
// -----------------------------------------------------------------------------

export const updateOperator = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid operator ID.",
      });
      return;
    }

    const db = getDB();
    const collection = getOperatorCollection();
    const operatorId = new ObjectId(id);

    const existingOperator = await collection.findOne({
      _id: operatorId,
      role: "operator",
    });

    if (!existingOperator) {
      res.status(404).json({
        success: false,
        message: "Operator not found.",
      });
      return;
    }

    const updates: {
      name?: string;
      phone?: string;
      isActive?: boolean;
      serviceAreaIds?: ObjectId[];
    } = {};

    if (req.body?.name !== undefined) {
      const name = getString(req.body.name);

      if (!name || name.length > 100) {
        res.status(400).json({
          success: false,
          message: "Please provide a valid operator name.",
        });
        return;
      }

      updates.name = name;
    }

    if (req.body?.phone !== undefined) {
      const phone = getString(req.body.phone);

      if (phone.length > 30) {
        res.status(400).json({
          success: false,
          message: "Phone number cannot exceed 30 characters.",
        });
        return;
      }

      updates.phone = phone;
    }

    if (req.body?.isActive !== undefined) {
      if (typeof req.body.isActive !== "boolean") {
        res.status(400).json({
          success: false,
          message: "Active status must be true or false.",
        });
        return;
      }

      updates.isActive = req.body.isActive;
    }

    if (req.body?.serviceAreaIds !== undefined) {
      const parsedAreas = parseServiceAreaIds(req.body.serviceAreaIds);

      if (!parsedAreas.valid) {
        res.status(400).json({
          success: false,
          message: "One or more selected service areas are invalid.",
        });
        return;
      }

      const validAreas = await validateActiveServiceAreas(parsedAreas.ids);

      if (!validAreas) {
        res.status(400).json({
          success: false,
          message:
            "One or more selected service areas do not exist or are inactive. Refresh the service areas and try again.",
        });
        return;
      }

      updates.serviceAreaIds = parsedAreas.ids;
    }

    // Password is optional during editing.
    // An empty or missing password leaves the existing password unchanged.
    const newPassword =
      typeof req.body?.password === "string"
        ? req.body.password
        : "";

    if (newPassword.length > 0) {
      if (newPassword.length < 8) {
        res.status(400).json({
          success: false,
          message: "New password must contain at least 8 characters.",
        });
        return;
      }

      if (newPassword.length > 128) {
        res.status(400).json({
          success: false,
          message: "New password cannot exceed 128 characters.",
        });
        return;
      }
    }

    if (Object.keys(updates).length === 0 && !newPassword) {
      res.status(400).json({
        success: false,
        message: "No valid changes were provided.",
      });
      return;
    }

    if (Object.keys(updates).length > 0) {
      await collection.updateOne(
        {
          _id: operatorId,
          role: "operator",
        },
        {
          $set: {
            ...updates,
            updatedAt: new Date(),
          },
        }
      );
    }

    if (newPassword) {
      const credentialAccount = await db.collection("account").findOne({
        userId: { $in: [operatorId, operatorId.toString()] },
        providerId: "credential",
      });

      if (!credentialAccount) {
        res.status(400).json({
          success: false,
          message:
            "This operator does not have a password-based login account. The password could not be changed.",
        });
        return;
      }

      const hashedPassword = await hashPassword(newPassword);

      await db.collection("account").updateOne(
        {
          _id: credentialAccount._id,
          providerId: "credential",
        },
        {
          $set: {
            password: hashedPassword,
            updatedAt: new Date(),
          },
        }
      );

      await db.collection("session").deleteMany({
        userId: { $in: [operatorId, operatorId.toString()] },
      });
    }

    const updatedOperator = await collection.findOne({
      _id: operatorId,
      role: "operator",
    });

    const serviceAreaIds = updatedOperator?.serviceAreaIds ?? [];
    const serviceAreas = await getServiceAreaDetails(serviceAreaIds);

    res.status(200).json({
      success: true,
      message: newPassword
        ? "Operator details and password updated successfully."
        : "Operator updated successfully.",
      data: {
        id: updatedOperator?._id.toString(),
        name: updatedOperator?.name,
        email: updatedOperator?.email,
        phone: updatedOperator?.phone ?? "",
        image: updatedOperator?.image ?? null,
        isActive: updatedOperator?.isActive !== false,
        serviceAreaIds: serviceAreaIds.map((areaId) => areaId.toString()),
        serviceAreas,
        updatedAt: updatedOperator?.updatedAt,
      },
    });
  } catch (error) {
    console.error("Update operator error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update operator.",
    });
  }
};

// -----------------------------------------------------------------------------
// ADMIN: DELETE AN OPERATOR WHO HAS NO ASSIGNED COLLECTION REQUESTS
// -----------------------------------------------------------------------------

export const deleteOperator = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid operator ID.",
      });
      return;
    }

    const db = getDB();
    const operatorId = new ObjectId(id);
    const userId = operatorId.toString();

    const operator = await db.collection("user").findOne({
      _id: operatorId,
      role: "operator",
    });

    if (!operator) {
      res.status(404).json({
        success: false,
        message: "Operator not found.",
      });
      return;
    }

    const assignedRequests = await db
      .collection("wasteRequests")
      .countDocuments({
        operatorId: userId,
      });

    if (assignedRequests > 0) {
      res.status(409).json({
        success: false,
        message:
          "This operator has assigned collection requests and cannot be deleted. Deactivate the operator instead.",
      });
      return;
    }

    const deleteResult = await db.collection("user").deleteOne({
      _id: operatorId,
      role: "operator",
    });

    if (deleteResult.deletedCount !== 1) {
      res.status(409).json({
        success: false,
        message:
          "The operator could not be deleted. Please refresh and try again.",
      });
      return;
    }

    const userIdValues = [userId, operatorId];

    await db.collection("session").deleteMany({
      userId: { $in: userIdValues },
    });

    await db.collection("account").deleteMany({
      userId: { $in: userIdValues },
    });

    res.status(200).json({
      success: true,
      message: "Operator deleted successfully.",
    });
  } catch (error) {
    console.error("Delete operator error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete operator.",
    });
  }
};

// -----------------------------------------------------------------------------
// OPERATOR: GET ONLY THE ACTIVE SERVICE AREAS ASSIGNED TO THE LOGGED-IN OPERATOR
// GET /api/operators/my-service-areas
// -----------------------------------------------------------------------------

export const getMyActiveServiceAreas = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    if (!ObjectId.isValid(req.user.id)) {
      res.status(401).json({
        success: false,
        message: "Invalid operator account.",
      });
      return;
    }

    const operator = await getOperatorCollection().findOne(
      {
        _id: new ObjectId(req.user.id),
        role: "operator",
      },
      {
        projection: {
          serviceAreaIds: 1,
        },
      }
    );

    if (!operator) {
      res.status(404).json({
        success: false,
        message: "Operator account not found.",
      });
      return;
    }

    const assignedIds = (operator.serviceAreaIds ?? []).filter(
      (id): id is ObjectId => id instanceof ObjectId
    );

    if (assignedIds.length === 0) {
      res.status(200).json({
        success: true,
        message: "No service areas are currently assigned.",
        data: [],
      });
      return;
    }

    const areas = await getServiceAreaCollection()
      .find({
        _id: { $in: assignedIds },
        isActive: true,
      })
      .project({
        _id: 1,
        name: 1,
        city: 1,
        district: 1,
      })
      .sort({ name: 1 })
      .toArray();

    res.status(200).json({
      success: true,
      message: "Assigned active service areas retrieved successfully.",
      data: areas.map((area) => ({
        id: area._id.toString(),
        name: area.name,
        city: area.city,
        district: area.district,
      })),
    });
  } catch (error) {
    console.error("Get operator active service areas error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve your assigned service areas.",
    });
  }
};

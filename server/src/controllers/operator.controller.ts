import type { Request, Response } from "express";
import { ObjectId } from "mongodb";
import { hashPassword } from "better-auth/crypto";

import { getDB } from "../config/db.js";
import { createAuth } from "../config/auth.js";
import {
  getOperatorCollection,
  getOperatorByEmail,
} from "../repositories/operator.repository.js";

const getString = (value: unknown): string => {
  return typeof value === "string" ? value.trim() : "";
};

// Admin: retrieve all operators.
export const getAllOperators = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const operators = await getOperatorCollection()
      .find({ role: "operator" })
      .sort({ createdAt: -1 })
      .toArray();

    const safeOperators = operators.map((operator) => ({
      id: operator._id.toString(),
      name: operator.name,
      email: operator.email,
      phone: operator.phone ?? "",
      image: operator.image ?? null,
      isActive: operator.isActive !== false,
      createdAt: operator.createdAt,
      updatedAt: operator.updatedAt,
    }));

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

// Admin: create a new operator using Better Auth.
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
          updatedAt: new Date(),
        },
      }
    );

    if (updateResult.matchedCount !== 1) {
      console.error(
        "Operator account created, but role assignment failed:",
        result.user.id
      );

      res.status(500).json({
        success: false,
        message:
          "The account was created, but Operator permissions could not be assigned. Please check the user collection before retrying.",
      });
      return;
    }

    const operator = await db.collection("user").findOne({
      _id: userId,
    });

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

// Admin: update operator information, password, or active status.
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

    // Update the existing user information first.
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

    // Update the existing Better Auth credential if a new password
    // was provided. Never store a plain-text password.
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

      // Revoke existing sessions so the operator must sign in again
      // using the newly updated password.
      await db.collection("session").deleteMany({
        userId: { $in: [operatorId, operatorId.toString()] },
      });
    }

    const updatedOperator = await collection.findOne({
      _id: operatorId,
      role: "operator",
    });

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

// Admin: delete an operator who has no assigned collection requests.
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

    // Preserve collection history by preventing deletion
    // whenever any waste request references this operator.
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

    // Delete only after verifying the operator and request history.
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

    // Remove Better Auth sessions and linked accounts.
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
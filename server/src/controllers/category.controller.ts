import type { Request, Response } from "express";
import { ObjectId } from "mongodb";

import { getDB } from "../config/db.js";
import { getCategoryCollection } from "../repositories/category.repository.js";
import type { Category } from "../types/category.types.js";

const getString = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const validateCategory = (
  body: Record<string, unknown>
):
  | {
      valid: true;
      data: Pick<
        Category,
        "name" | "description" | "image" | "acceptedWaste" | "pricePerKg"
      >;
    }
  | { valid: false; message: string } => {
  const name = getString(body.name);
  const description = getString(body.description);
  const image = getString(body.image);
  const pricePerKg = Number(body.pricePerKg);

  const acceptedWaste = Array.isArray(body.acceptedWaste)
    ? body.acceptedWaste
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean)
    : [];

  if (!name || !description || !image) {
    return {
      valid: false,
      message: "Name, description, and category image are required.",
    };
  }

  if (name.length > 100 || description.length > 1000) {
    return {
      valid: false,
      message: "Name or description exceeds the allowed length.",
    };
  }

  if (acceptedWaste.length === 0 || acceptedWaste.length > 30) {
    return {
      valid: false,
      message: "Add at least one accepted waste type.",
    };
  }

  if (acceptedWaste.some((item) => item.length > 100)) {
    return {
      valid: false,
      message: "Each accepted waste type must be under 100 characters.",
    };
  }

  if (!Number.isFinite(pricePerKg) || pricePerKg < 0) {
    return {
      valid: false,
      message: "Enter a valid price per kg.",
    };
  }

  if (!/^https?:\/\/.+/i.test(image)) {
    return {
      valid: false,
      message: "Please provide a valid category image URL.",
    };
  }

  return {
    valid: true,
    data: {
      name,
      description,
      image,
      acceptedWaste: [...new Set(acceptedWaste)],
      pricePerKg,
    },
  };
};

// Public: retrieve active categories only.
export const getCategories = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const categories = await getCategoryCollection()
      .find({ isActive: true })
      .sort({ createdAt: -1 })
      .toArray();

    res.status(200).json({
      success: true,
      message: "Categories retrieved successfully.",
      data: categories,
    });
  } catch (error) {
    console.error("Get categories error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve categories.",
    });
  }
};

// Public: retrieve one active category by ID.
export const getCategoryById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid category ID.",
      });
      return;
    }

    const category = await getCategoryCollection().findOne({
      _id: new ObjectId(id),
      isActive: true,
    });

    if (!category) {
      res.status(404).json({
        success: false,
        message: "Category not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Category retrieved successfully.",
      data: category,
    });
  } catch (error) {
    console.error("Get category error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve category.",
    });
  }
};

// Admin: retrieve all categories, including inactive ones.
export const getAllCategories = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const categories = await getCategoryCollection()
      .find()
      .sort({ createdAt: -1 })
      .toArray();

    res.status(200).json({
      success: true,
      message: "Categories retrieved successfully.",
      data: categories,
    });
  } catch (error) {
    console.error("Get all categories error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve categories.",
    });
  }
};

// Admin: create a category.
export const createCategory = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const validation = validateCategory(req.body ?? {});

    if (!validation.valid) {
      res.status(400).json({
        success: false,
        message: validation.message,
      });
      return;
    }

    const collection = getCategoryCollection();
    const { name } = validation.data;

    const duplicate = await collection.findOne({
      name: { $regex: `^${escapeRegex(name)}$`, $options: "i" },
    });

    if (duplicate) {
      res.status(409).json({
        success: false,
        message: "A category with this name already exists.",
      });
      return;
    }

    const now = new Date();

    const newCategory: Category = {
      ...validation.data,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const result = await collection.insertOne(newCategory);

    res.status(201).json({
      success: true,
      message: "Category created successfully.",
      data: {
        ...newCategory,
        _id: result.insertedId,
      },
    });
  } catch (error) {
    console.error("Create category error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create category.",
    });
  }
};

// Admin: update category information or active status.
export const updateCategory = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid category ID.",
      });
      return;
    }

    const collection = getCategoryCollection();
    const categoryId = new ObjectId(id);

    const existingCategory = await collection.findOne({
      _id: categoryId,
    });

    if (!existingCategory) {
      res.status(404).json({
        success: false,
        message: "Category not found.",
      });
      return;
    }

    const updates: Partial<Category> = {};

    if (
      req.body?.name !== undefined ||
      req.body?.description !== undefined ||
      req.body?.image !== undefined ||
      req.body?.acceptedWaste !== undefined ||
      req.body?.pricePerKg !== undefined
    ) {
      const validation = validateCategory({
        name: req.body.name ?? existingCategory.name,
        description:
          req.body.description ?? existingCategory.description,
        image: req.body.image ?? existingCategory.image,
        acceptedWaste:
          req.body.acceptedWaste ?? existingCategory.acceptedWaste,
        pricePerKg:
          req.body.pricePerKg ?? existingCategory.pricePerKg ?? 0,
      });

      if (!validation.valid) {
        res.status(400).json({
          success: false,
          message: validation.message,
        });
        return;
      }

      Object.assign(updates, validation.data);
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

    if (Object.keys(updates).length === 0) {
      res.status(400).json({
        success: false,
        message: "No valid changes were provided.",
      });
      return;
    }

    const updatedName = updates.name ?? existingCategory.name;

    const duplicate = await collection.findOne({
      _id: { $ne: categoryId },
      name: {
        $regex: `^${escapeRegex(updatedName)}$`,
        $options: "i",
      },
    });

    if (duplicate) {
      res.status(409).json({
        success: false,
        message: "Another category with this name already exists.",
      });
      return;
    }

    await collection.updateOne(
      { _id: categoryId },
      {
        $set: {
          ...updates,
          updatedAt: new Date(),
        },
      }
    );

    const updatedCategory = await collection.findOne({
      _id: categoryId,
    });

    res.status(200).json({
      success: true,
      message: "Category updated successfully.",
      data: updatedCategory,
    });
  } catch (error) {
    console.error("Update category error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update category.",
    });
  }
};

// Admin: delete a category only when no collection request uses it.
export const deleteCategory = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid category ID.",
      });
      return;
    }

    const categoryId = new ObjectId(id);
    const collection = getCategoryCollection();

    const category = await collection.findOne({
      _id: categoryId,
    });

    if (!category) {
      res.status(404).json({
        success: false,
        message: "Category not found.",
      });
      return;
    }

    const existingRequests = await getDB()
      .collection("wasteRequests")
      .countDocuments({
        $or: [
          { "items.categoryId": categoryId },
          { categoryId },
        ],
      });

    if (existingRequests > 0) {
      res.status(409).json({
        success: false,
        message:
          "This category is already used in collection requests. Deactivate it instead of deleting it.",
      });
      return;
    }

    await collection.deleteOne({ _id: categoryId });

    res.status(200).json({
      success: true,
      message: "Category deleted successfully.",
    });
  } catch (error) {
    console.error("Delete category error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete category.",
    });
  }
};
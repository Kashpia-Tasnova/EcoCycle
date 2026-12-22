
import type { Request, Response } from "express";
import { ObjectId } from "mongodb";

import { getDB } from "../config/db.js";
import { getRecyclingCenterCollection } from "../repositories/recycling-center.repository.js";
import type { RecyclingCenter } from "../types/recycling-center.types.js";

const escapeRegex = (value: string): string => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const getString = (value: unknown): string => {
  return typeof value === "string" ? value.trim() : "";
};

const getStringArray = (value: unknown): string[] | null => {
  if (!Array.isArray(value)) return null;

  if (!value.every((item) => typeof item === "string")) {
    return null;
  }

  return [
    ...new Set(
      value
        .map((item: string) => item.trim())
        .filter(Boolean)
    ),
  ];
};

// Public: retrieve active recycling centers.
export const getActiveRecyclingCenters = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const centers = await getRecyclingCenterCollection()
      .find({ isActive: true })
      .sort({ name: 1 })
      .toArray();

    res.status(200).json({
      success: true,
      message: "Active recycling centers retrieved successfully.",
      data: centers,
    });
  } catch (error) {
    console.error("Get active recycling centers error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve recycling centers.",
    });
  }
};

// Admin: retrieve all recycling centers.
export const getAllRecyclingCenters = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const centers = await getRecyclingCenterCollection()
      .find()
      .sort({ createdAt: -1 })
      .toArray();

    res.status(200).json({
      success: true,
      message: "Recycling centers retrieved successfully.",
      data: centers,
    });
  } catch (error) {
    console.error("Get recycling centers error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve recycling centers.",
    });
  }
};

// Admin: create a recycling center.
export const createRecyclingCenter = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const name = getString(req.body?.name);
    const address = getString(req.body?.address);
    const city = getString(req.body?.city);
    const district = getString(req.body?.district);
    const contactPerson = getString(req.body?.contactPerson);
    const phone = getString(req.body?.phone);
    const email = getString(req.body?.email);
    const description = getString(req.body?.description);
    const acceptedMaterials = getStringArray(
      req.body?.acceptedMaterials
    );

    if (!name || !address || !city || !district) {
      res.status(400).json({
        success: false,
        message:
          "Center name, address, city, and district are required.",
      });
      return;
    }

    if (acceptedMaterials === null || acceptedMaterials.length === 0) {
      res.status(400).json({
        success: false,
        message: "Please provide at least one accepted material.",
      });
      return;
    }

    if (
      name.length > 150 ||
      address.length > 500 ||
      city.length > 100 ||
      district.length > 100 ||
      contactPerson.length > 100 ||
      phone.length > 30 ||
      email.length > 150 ||
      description.length > 1000 ||
      acceptedMaterials.some((material) => material.length > 100)
    ) {
      res.status(400).json({
        success: false,
        message: "One or more fields exceed the allowed length.",
      });
      return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
      return;
    }

    const collection = getRecyclingCenterCollection();

    const existingCenter = await collection.findOne({
      name: {
        $regex: `^${escapeRegex(name)}$`,
        $options: "i",
      },
      city: {
        $regex: `^${escapeRegex(city)}$`,
        $options: "i",
      },
      district: {
        $regex: `^${escapeRegex(district)}$`,
        $options: "i",
      },
    });

    if (existingCenter) {
      res.status(409).json({
        success: false,
        message: "This recycling center already exists.",
      });
      return;
    }

    const now = new Date();

    const newCenter: RecyclingCenter = {
      name,
      address,
      city,
      district,
      acceptedMaterials,
      ...(contactPerson ? { contactPerson } : {}),
      ...(phone ? { phone } : {}),
      ...(email ? { email } : {}),
      ...(description ? { description } : {}),
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const result = await collection.insertOne(newCenter);

    res.status(201).json({
      success: true,
      message: "Recycling center created successfully.",
      data: {
        ...newCenter,
        _id: result.insertedId,
      },
    });
  } catch (error) {
    console.error("Create recycling center error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create recycling center.",
    });
  }
};

// Admin: update recycling center information or active status.
export const updateRecyclingCenter = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid recycling center ID.",
      });
      return;
    }

    const collection = getRecyclingCenterCollection();
    const centerId = new ObjectId(id);

    const existingCenter = await collection.findOne({
      _id: centerId,
    });

    if (!existingCenter) {
      res.status(404).json({
        success: false,
        message: "Recycling center not found.",
      });
      return;
    }

    const updates: Partial<RecyclingCenter> = {};

    if (req.body?.name !== undefined) {
      const name = getString(req.body.name);

      if (!name || name.length > 150) {
        res.status(400).json({
          success: false,
          message: "Please provide a valid center name.",
        });
        return;
      }

      updates.name = name;
    }

    if (req.body?.address !== undefined) {
      const address = getString(req.body.address);

      if (!address || address.length > 500) {
        res.status(400).json({
          success: false,
          message: "Please provide a valid center address.",
        });
        return;
      }

      updates.address = address;
    }

    if (req.body?.city !== undefined) {
      const city = getString(req.body.city);

      if (!city || city.length > 100) {
        res.status(400).json({
          success: false,
          message: "Please provide a valid city.",
        });
        return;
      }

      updates.city = city;
    }

    if (req.body?.district !== undefined) {
      const district = getString(req.body.district);

      if (!district || district.length > 100) {
        res.status(400).json({
          success: false,
          message: "Please provide a valid district.",
        });
        return;
      }

      updates.district = district;
    }

    if (req.body?.contactPerson !== undefined) {
      const contactPerson = getString(req.body.contactPerson);

      if (contactPerson.length > 100) {
        res.status(400).json({
          success: false,
          message: "Contact person name is too long.",
        });
        return;
      }

      updates.contactPerson = contactPerson;
    }

    if (req.body?.phone !== undefined) {
      const phone = getString(req.body.phone);

      if (phone.length > 30) {
        res.status(400).json({
          success: false,
          message: "Phone number is too long.",
        });
        return;
      }

      updates.phone = phone;
    }

    if (req.body?.email !== undefined) {
      const email = getString(req.body.email);

      if (
        email.length > 150 ||
        (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      ) {
        res.status(400).json({
          success: false,
          message: "Please provide a valid email address.",
        });
        return;
      }

      updates.email = email;
    }

    if (req.body?.description !== undefined) {
      if (typeof req.body.description !== "string") {
        res.status(400).json({
          success: false,
          message: "Description must be text.",
        });
        return;
      }

      const description = req.body.description.trim();

      if (description.length > 1000) {
        res.status(400).json({
          success: false,
          message: "Description cannot exceed 1,000 characters.",
        });
        return;
      }

      updates.description = description;
    }

    if (req.body?.acceptedMaterials !== undefined) {
      const acceptedMaterials = getStringArray(
        req.body.acceptedMaterials
      );

      if (
        acceptedMaterials === null ||
        acceptedMaterials.length === 0 ||
        acceptedMaterials.some((material) => material.length > 100)
      ) {
        res.status(400).json({
          success: false,
          message: "Please provide valid accepted materials.",
        });
        return;
      }

      updates.acceptedMaterials = acceptedMaterials;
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

    const updatedName = updates.name ?? existingCenter.name;
    const updatedCity = updates.city ?? existingCenter.city;
    const updatedDistrict =
      updates.district ?? existingCenter.district;

    const duplicateCenter = await collection.findOne({
      _id: { $ne: centerId },
      name: {
        $regex: `^${escapeRegex(updatedName)}$`,
        $options: "i",
      },
      city: {
        $regex: `^${escapeRegex(updatedCity)}$`,
        $options: "i",
      },
      district: {
        $regex: `^${escapeRegex(updatedDistrict)}$`,
        $options: "i",
      },
    });

    if (duplicateCenter) {
      res.status(409).json({
        success: false,
        message:
          "Another recycling center with these details already exists.",
      });
      return;
    }

    await collection.updateOne(
      { _id: centerId },
      {
        $set: {
          ...updates,
          updatedAt: new Date(),
        },
      }
    );

    const updatedCenter = await collection.findOne({
      _id: centerId,
    });

    res.status(200).json({
      success: true,
      message: "Recycling center updated successfully.",
      data: updatedCenter,
    });
  } catch (error) {
    console.error("Update recycling center error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update recycling center.",
    });
  }
};

// Admin: delete an unused recycling center.
export const deleteRecyclingCenter = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid recycling center ID.",
      });
      return;
    }

    const collection = getRecyclingCenterCollection();
    const centerId = new ObjectId(id);

    const center = await collection.findOne({
      _id: centerId,
    });

    if (!center) {
      res.status(404).json({
        success: false,
        message: "Recycling center not found.",
      });
      return;
    }

    // Prevent deletion when the center is referenced by a request.
    const existingRequests = await getDB()
      .collection("wasteRequests")
      .countDocuments({
        recyclingCenterId: centerId,
      });

    if (existingRequests > 0) {
      res.status(409).json({
        success: false,
        message:
          "This recycling center is already used by waste requests. Deactivate it instead of deleting it.",
      });
      return;
    }

    await collection.deleteOne({
      _id: centerId,
    });

    res.status(200).json({
      success: true,
      message: "Recycling center deleted successfully.",
    });
  } catch (error) {
    console.error("Delete recycling center error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete recycling center.",
    });
  }
};

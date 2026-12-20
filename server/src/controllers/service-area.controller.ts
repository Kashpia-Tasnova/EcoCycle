
import type { Request, Response } from "express";
import { ObjectId } from "mongodb";

import { getDB } from "../config/db.js";
import { getServiceAreaCollection } from "../repositories/service-area.repository.js";
import type { ServiceArea } from "../types/service-area.types.js";

const escapeRegex = (value: string): string => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const getString = (value: unknown): string => {
  return typeof value === "string" ? value.trim() : "";
};

// Public: retrieve active service areas for customer pickup forms.
export const getActiveServiceAreas = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const areas = await getServiceAreaCollection()
      .find({ isActive: true })
      .sort({ name: 1 })
      .toArray();

    res.status(200).json({
      success: true,
      message: "Active service areas retrieved successfully.",
      data: areas,
    });
  } catch (error) {
    console.error("Get active service areas error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve service areas.",
    });
  }
};

// Admin: retrieve all service areas, including inactive ones.
export const getAllServiceAreas = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const areas = await getServiceAreaCollection()
      .find()
      .sort({ createdAt: -1 })
      .toArray();

    res.status(200).json({
      success: true,
      message: "Service areas retrieved successfully.",
      data: areas,
    });
  } catch (error) {
    console.error("Get service areas error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve service areas.",
    });
  }
};

// Admin: create a service area.
export const createServiceArea = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const name = getString(req.body?.name);
    const city = getString(req.body?.city);
    const district = getString(req.body?.district);
    const description = getString(req.body?.description);

    if (!name || !city || !district) {
      res.status(400).json({
        success: false,
        message: "Area name, city, and district are required.",
      });
      return;
    }

    if (
      name.length > 100 ||
      city.length > 100 ||
      district.length > 100 ||
      description.length > 500
    ) {
      res.status(400).json({
        success: false,
        message: "One or more fields exceed the allowed length.",
      });
      return;
    }

    const collection = getServiceAreaCollection();

    const existingArea = await collection.findOne({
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

    if (existingArea) {
      res.status(409).json({
        success: false,
        message: "This service area already exists.",
      });
      return;
    }

    const now = new Date();

    const newArea: ServiceArea = {
      name,
      city,
      district,
      ...(description ? { description } : {}),
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const result = await collection.insertOne(newArea);

    res.status(201).json({
      success: true,
      message: "Service area created successfully.",
      data: {
        ...newArea,
        _id: result.insertedId,
      },
    });
  } catch (error) {
    console.error("Create service area error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create service area.",
    });
  }
};

// Admin: update service area information or active status.
export const updateServiceArea = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid service area ID.",
      });
      return;
    }

    const collection = getServiceAreaCollection();
    const areaId = new ObjectId(id);

    const existingArea = await collection.findOne({
      _id: areaId,
    });

    if (!existingArea) {
      res.status(404).json({
        success: false,
        message: "Service area not found.",
      });
      return;
    }

    const updates: Partial<ServiceArea> = {};

    if (req.body?.name !== undefined) {
      const name = getString(req.body.name);

      if (!name || name.length > 100) {
        res.status(400).json({
          success: false,
          message: "Please provide a valid area name.",
        });
        return;
      }

      updates.name = name;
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

    if (req.body?.description !== undefined) {
      if (typeof req.body.description !== "string") {
        res.status(400).json({
          success: false,
          message: "Description must be text.",
        });
        return;
      }

      const description = req.body.description.trim();

      if (description.length > 500) {
        res.status(400).json({
          success: false,
          message: "Description cannot exceed 500 characters.",
        });
        return;
      }

      updates.description = description;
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

    const updatedName = updates.name ?? existingArea.name;
    const updatedCity = updates.city ?? existingArea.city;
    const updatedDistrict =
      updates.district ?? existingArea.district;

    const duplicateArea = await collection.findOne({
      _id: { $ne: areaId },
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

    if (duplicateArea) {
      res.status(409).json({
        success: false,
        message:
          "Another service area with these details already exists.",
      });
      return;
    }

    const updatedAt = new Date();

    await collection.updateOne(
      { _id: areaId },
      {
        $set: {
          ...updates,
          updatedAt,
        },
      }
    );

    const updatedArea = await collection.findOne({
      _id: areaId,
    });

    res.status(200).json({
      success: true,
      message: "Service area updated successfully.",
      data: updatedArea,
    });
  } catch (error) {
    console.error("Update service area error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update service area.",
    });
  }
};

// Admin: delete an unused service area.
export const deleteServiceArea = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid service area ID.",
      });
      return;
    }

    const collection = getServiceAreaCollection();
    const areaId = new ObjectId(id);

    const area = await collection.findOne({
      _id: areaId,
    });

    if (!area) {
      res.status(404).json({
        success: false,
        message: "Service area not found.",
      });
      return;
    }

    // Check whether this area is referenced by existing requests.
    const existingRequests = await getDB()
      .collection("wasteRequests")
      .countDocuments({
        "address.area": area.name,
      });

    if (existingRequests > 0) {
      res.status(409).json({
        success: false,
        message:
          "This service area is already used by waste requests. Deactivate it instead of deleting it.",
      });
      return;
    }

    await collection.deleteOne({
      _id: areaId,
    });

    res.status(200).json({
      success: true,
      message: "Service area deleted successfully.",
    });
  } catch (error) {
    console.error("Delete service area error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete service area.",
    });
  }
};

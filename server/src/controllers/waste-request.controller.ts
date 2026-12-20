
import type { Request, Response } from "express";
import { ObjectId } from "mongodb";

import { getCategoryCollection } from "../repositories/category.repository.js";
import { getWasteRequestCollection } from "../repositories/waste-request.repository.js";
import type { WasteRequest } from "../types/waste-request.types.js";

// Create a waste collection request.
export const createWasteRequest = async (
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

    const {
      categoryId,
      estimatedWeightKg,
      address,
      preferredDate,
      preferredTimeSlot,
      description,
      imageUrl,
    } = req.body;

    // Validate category.
    if (
      typeof categoryId !== "string" ||
      !ObjectId.isValid(categoryId)
    ) {
      res.status(400).json({
        success: false,
        message: "Please select a valid waste category.",
      });
      return;
    }

    // Validate estimated weight.
    if (
      typeof estimatedWeightKg !== "number" ||
      !Number.isFinite(estimatedWeightKg) ||
      estimatedWeightKg <= 0
    ) {
      res.status(400).json({
        success: false,
        message: "Estimated waste weight must be greater than zero.",
      });
      return;
    }

    // Validate address.
    if (
      !address ||
      typeof address !== "object" ||
      typeof address.street !== "string" ||
      !address.street.trim() ||
      typeof address.area !== "string" ||
      !address.area.trim() ||
      typeof address.city !== "string" ||
      !address.city.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide a complete pickup address.",
      });
      return;
    }

    // Validate preferred date.
    if (typeof preferredDate !== "string") {
      res.status(400).json({
        success: false,
        message: "Please select a preferred pickup date.",
      });
      return;
    }

    const pickupDate = new Date(preferredDate);

    if (Number.isNaN(pickupDate.getTime())) {
      res.status(400).json({
        success: false,
        message: "Invalid pickup date.",
      });
      return;
    }

    // Compare calendar dates using UTC to support date-only input.
    const selectedDay = Date.UTC(
      pickupDate.getUTCFullYear(),
      pickupDate.getUTCMonth(),
      pickupDate.getUTCDate()
    );

    const today = new Date();

    const todayDay = Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate()
    );

    if (selectedDay < todayDay) {
      res.status(400).json({
        success: false,
        message: "Pickup date cannot be in the past.",
      });
      return;
    }

    // Validate time slot.
    if (
      typeof preferredTimeSlot !== "string" ||
      !preferredTimeSlot.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Please select a preferred pickup time slot.",
      });
      return;
    }

    // Validate optional fields.
    if (
      description !== undefined &&
      typeof description !== "string"
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid request description.",
      });
      return;
    }

    if (
      imageUrl !== undefined &&
      (typeof imageUrl !== "string" || !imageUrl.trim())
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid waste image URL.",
      });
      return;
    }

    // Retrieve the active category from MongoDB.
    const category = await getCategoryCollection().findOne({
      _id: new ObjectId(categoryId),
      isActive: true,
    });

    if (!category) {
      res.status(404).json({
        success: false,
        message: "Selected waste category was not found or is inactive.",
      });
      return;
    }

    if (
      typeof category.pricePerKg !== "number" ||
      !Number.isFinite(category.pricePerKg) ||
      category.pricePerKg < 0
    ) {
      res.status(400).json({
        success: false,
        message: "Pricing is not configured for this waste category.",
      });
      return;
    }

    // Calculate the fee on the server.
    const estimatedFee = Number(
      (estimatedWeightKg * category.pricePerKg).toFixed(2)
    );

    const now = new Date();

    const wasteRequest: WasteRequest = {
      customerId: req.user.id,

      categoryId: category._id!,
      categoryName: category.name,

      estimatedWeightKg,
      estimatedFee,

      address: {
        street: address.street.trim(),
        area: address.area.trim(),
        city: address.city.trim(),
        ...(typeof address.postalCode === "string" &&
        address.postalCode.trim()
          ? { postalCode: address.postalCode.trim() }
          : {}),
        ...(typeof address.additionalDetails === "string" &&
        address.additionalDetails.trim()
          ? {
              additionalDetails:
                address.additionalDetails.trim(),
            }
          : {}),
      },

      preferredDate: pickupDate,
      preferredTimeSlot: preferredTimeSlot.trim(),

      ...(typeof description === "string" &&
      description.trim()
        ? { description: description.trim() }
        : {}),

      ...(typeof imageUrl === "string"
        ? { imageUrl: imageUrl.trim() }
        : {}),

      status: "REQUESTED",
      paymentStatus: "UNPAID",

      createdAt: now,
      updatedAt: now,
    };

    const result = await getWasteRequestCollection().insertOne(
      wasteRequest
    );

    res.status(201).json({
      success: true,
      message: "Waste collection request created successfully.",
      data: {
        ...wasteRequest,
        _id: result.insertedId,
      },
    });
  } catch (error) {
    console.error("Create waste request error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create waste collection request.",
    });
  }
};

// Get all requests belonging to the authenticated customer.
export const getMyWasteRequests = async (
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

    const requests = await getWasteRequestCollection()
      .find({
        customerId: req.user.id,
      })
      .sort({ createdAt: -1 })
      .toArray();

    res.status(200).json({
      success: true,
      message: "Your waste collection requests were retrieved successfully.",
      data: requests,
    });
  } catch (error) {
    console.error("Get customer waste requests error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve waste collection requests.",
    });
  }
};

// Get one request belonging to the authenticated customer.
export const getMyWasteRequestById = async (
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

    const id = req.params.id;

    if (typeof id !== "string" || !ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid waste request ID.",
      });
      return;
    }

    const wasteRequest = await getWasteRequestCollection().findOne({
      _id: new ObjectId(id),
      customerId: req.user.id,
    });

    if (!wasteRequest) {
      res.status(404).json({
        success: false,
        message: "Waste collection request not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Waste collection request retrieved successfully.",
      data: wasteRequest,
    });
  } catch (error) {
    console.error("Get waste request by ID error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve waste collection request.",
    });
  }
};

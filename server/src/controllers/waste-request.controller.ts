
import type { Request, Response } from "express";
import { randomBytes } from "node:crypto";
import { ObjectId } from "mongodb";

import { getCategoryCollection } from "../repositories/category.repository.js";
import { getWasteRequestCollection } from "../repositories/waste-request.repository.js";

import type {
  WasteRequest,
  WasteRequestItem,
} from "../types/waste-request.types.js";

interface RequestItemInput {
  categoryId: string;
  estimatedWeightKg: number;
  description?: string;
  imageUrl?: string;
}

interface AddressInput {
  street: string;
  area: string;
  city: string;
  postalCode?: string;
  additionalDetails?: string;
}

// Generate a unique, readable request number.
const generateRequestNumber = async (): Promise<string> => {
  const collection = getWasteRequestCollection();

  let requestNumber = "";

  do {
    const date = new Date();
    const datePart = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("");

    const randomPart = randomBytes(3)
      .toString("hex")
      .toUpperCase();

    requestNumber = `ECO-${datePart}-${randomPart}`;
  } while (await collection.findOne({ requestNumber }));

  return requestNumber;
};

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
      items,
      categoryId,
      estimatedWeightKg,
      address,
      preferredDate,
      preferredTimeSlot,
      description,
      imageUrl,
    } = req.body;

    // Support both the new multi-category payload and the old
    // single-category payload during the frontend transition.
    let requestItems: RequestItemInput[];

    if (Array.isArray(items)) {
      requestItems = items;
    } else if (categoryId !== undefined) {
      requestItems = [
        {
          categoryId,
          estimatedWeightKg,
          description,
          imageUrl,
        },
      ];
    } else {
      res.status(400).json({
        success: false,
        message: "Please select at least one waste category.",
      });
      return;
    }

    if (requestItems.length === 0) {
      res.status(400).json({
        success: false,
        message: "Please select at least one waste category.",
      });
      return;
    }

    if (requestItems.length > 20) {
      res.status(400).json({
        success: false,
        message: "You can select a maximum of 20 waste categories.",
      });
      return;
    }

    // Validate each requested category and estimated weight.
    const categoryIds: ObjectId[] = [];
    const seenCategoryIds = new Set<string>();

    for (const item of requestItems) {
      if (
        !item ||
        typeof item !== "object" ||
        typeof item.categoryId !== "string" ||
        !ObjectId.isValid(item.categoryId)
      ) {
        res.status(400).json({
          success: false,
          message: "Please select valid waste categories.",
        });
        return;
      }

      const normalizedId = item.categoryId.toLowerCase();

      if (seenCategoryIds.has(normalizedId)) {
        res.status(400).json({
          success: false,
          message: "A waste category cannot be selected more than once.",
        });
        return;
      }

      seenCategoryIds.add(normalizedId);

      if (
        typeof item.estimatedWeightKg !== "number" ||
        !Number.isFinite(item.estimatedWeightKg) ||
        item.estimatedWeightKg <= 0
      ) {
        res.status(400).json({
          success: false,
          message: "Every category must have a weight greater than zero.",
        });
        return;
      }

      if (
        item.description !== undefined &&
        typeof item.description !== "string"
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid category description.",
        });
        return;
      }

      if (
        item.imageUrl !== undefined &&
        (typeof item.imageUrl !== "string" || !item.imageUrl.trim())
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid category image URL.",
        });
        return;
      }

      categoryIds.push(new ObjectId(item.categoryId));
    }

    // Validate pickup address.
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

    const pickupAddress = address as AddressInput;

    // Validate preferred pickup date.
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

    // Compare calendar dates using UTC.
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

    // Validate preferred time slot.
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

    // Validate optional request description.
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
      (typeof imageUrl !== "string" ||
        !imageUrl.trim())
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid waste image URL.",
      });
      return;
    }

    // Retrieve all selected active categories from MongoDB.
    const categories = await getCategoryCollection()
      .find({
        _id: { $in: categoryIds },
        isActive: true,
      })
      .toArray();

    if (categories.length !== categoryIds.length) {
      res.status(404).json({
        success: false,
        message:
          "One or more selected waste categories were not found or are inactive.",
      });
      return;
    }

    // Create category snapshots using database prices.
    // Never trust prices or fees sent by the frontend.
    const categoryMap = new Map(
      categories.map((category) => [
        category._id!.toString(),
        category,
      ])
    );

    const savedItems: WasteRequestItem[] = requestItems.map(
      (item) => {
        const category = categoryMap.get(
          item.categoryId.toLowerCase()
        );

        if (
          !category ||
          typeof category.pricePerKg !== "number" ||
          !Number.isFinite(category.pricePerKg) ||
          category.pricePerKg < 0
        ) {
          throw new Error(
            `Pricing is not configured for category ${item.categoryId}.`
          );
        }

        const unitPrice = category.pricePerKg;

        const itemEstimatedFee = Number(
          (item.estimatedWeightKg * unitPrice).toFixed(2)
        );

        return {
          categoryId: category._id!,
          categoryName: category.name,
          estimatedWeightKg: item.estimatedWeightKg,
          unitPrice,
          estimatedFee: itemEstimatedFee,

          ...(typeof item.description === "string" &&
          item.description.trim()
            ? { description: item.description.trim() }
            : {}),

          ...(typeof item.imageUrl === "string" &&
          item.imageUrl.trim()
            ? { imageUrl: item.imageUrl.trim() }
            : {}),
        };
      }
    );

    const estimatedFee = Number(
      savedItems
        .reduce((total, item) => total + item.estimatedFee, 0)
        .toFixed(2)
    );

    // Keep legacy fields for a single-category request.
    // Multi-category requests use the items array.
    const legacyFields =
      savedItems.length === 1
        ? {
            categoryId: savedItems[0].categoryId,
            categoryName: savedItems[0].categoryName,
            estimatedWeightKg:
              savedItems[0].estimatedWeightKg,
            estimatedFee: savedItems[0].estimatedFee,
          }
        : {};

    const now = new Date();
    const requestNumber = await generateRequestNumber();

    const wasteRequest: WasteRequest = {
      customerId: req.user.id,

      requestNumber,

      items: savedItems,

      ...legacyFields,

      address: {
        street: pickupAddress.street.trim(),
        area: pickupAddress.area.trim(),
        city: pickupAddress.city.trim(),

        ...(typeof pickupAddress.postalCode === "string" &&
        pickupAddress.postalCode.trim()
          ? {
              postalCode: pickupAddress.postalCode.trim(),
            }
          : {}),

        ...(typeof pickupAddress.additionalDetails === "string" &&
        pickupAddress.additionalDetails.trim()
          ? {
              additionalDetails:
                pickupAddress.additionalDetails.trim(),
            }
          : {}),
      },

      preferredDate: pickupDate,
      preferredTimeSlot: preferredTimeSlot.trim(),

      ...(typeof description === "string" &&
      description.trim()
        ? { description: description.trim() }
        : {}),

      ...(typeof imageUrl === "string" && imageUrl.trim()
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
      message:
        error instanceof Error &&
        error.message.startsWith("Pricing is not configured")
          ? error.message
          : "Failed to create waste collection request.",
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
      message:
        "Your waste collection requests were retrieved successfully.",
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

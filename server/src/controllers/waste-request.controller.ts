
import type { Request, Response } from "express";
import { randomBytes } from "node:crypto";
import { ObjectId } from "mongodb";

import { getDB } from "../config/db.js";
import { getCategoryCollection } from "../repositories/category.repository.js";
import { getOperatorById } from "../repositories/operator.repository.js";
import { getWasteRequestCollection } from "../repositories/waste-request.repository.js";

import {
  createNotification,
  notifyAdmins,
} from "../services/notification.service.js";

import type {
  WasteRequest,
  WasteRequestItem,
  WasteRequestStatus,
  PaymentStatus,
} from "../types/waste-request.types.js";

interface RequestItemInput {
  categoryId: string;
  estimatedWeightKg: number;
  description?: string;
  imageUrl?: string;
  imageUrls?: string[];
}

type WasteRequestItemWithImages = WasteRequestItem & {
  imageUrls?: string[];
};

interface AddressInput {
  street: string;
  area: string;
  city: string;
  postalCode?: string;
  additionalDetails?: string;
}

const MAX_IMAGES_PER_CATEGORY = 10;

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

    const randomPart = randomBytes(3).toString("hex").toUpperCase();

    requestNumber = `ECO-${datePart}-${randomPart}`;
  } while (await collection.findOne({ requestNumber }));

  return requestNumber;
};

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getValidRequestId = (
  req: Request,
  res: Response
): ObjectId | null => {
  const id = req.params.id;

  if (typeof id !== "string" || !ObjectId.isValid(id)) {
    res.status(400).json({
      success: false,
      message: "Invalid waste request ID.",
    });

    return null;
  }

  return new ObjectId(id);
};

const getCustomerDetails = async (customerId: string) => {
  if (!ObjectId.isValid(customerId)) {
    return null;
  }

  const customer = await getDB()
    .collection("user")
    .findOne(
      {
        _id: new ObjectId(customerId),
        role: "customer",
      },
      {
        projection: {
          name: 1,
          email: 1,
          phone: 1,
          image: 1,
        },
      }
    );

  if (!customer) {
    return null;
  }

  return {
    _id: customer._id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    image: customer.image,
  };
};

// -----------------------------------------------------------------------------
// CUSTOMER: Create a waste collection request.
// Supports multiple images for every waste category.
// -----------------------------------------------------------------------------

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

      // Validate the legacy single-image field.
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

      // Validate the new multiple-image field.
      if (item.imageUrls !== undefined) {
        if (!Array.isArray(item.imageUrls)) {
          res.status(400).json({
            success: false,
            message: "Category image URLs must be an array.",
          });

          return;
        }

        if (item.imageUrls.length > MAX_IMAGES_PER_CATEGORY) {
          res.status(400).json({
            success: false,
            message: `You can upload a maximum of ${MAX_IMAGES_PER_CATEGORY} images per category.`,
          });

          return;
        }

        const hasInvalidImageUrl = item.imageUrls.some(
          (url) => typeof url !== "string" || !url.trim()
        );

        if (hasInvalidImageUrl) {
          res.status(400).json({
            success: false,
            message: "One or more category image URLs are invalid.",
          });

          return;
        }
      }

      categoryIds.push(new ObjectId(item.categoryId));
    }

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

    if (description !== undefined && typeof description !== "string") {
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

    const categoryMap = new Map(
      categories.map((category) => [
        category._id!.toString(),
        category,
      ])
    );

    const savedItems: WasteRequestItemWithImages[] =
      requestItems.map((item) => {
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

        // Prefer the new array field.
        // Fall back to the old single-image field for compatibility.
        const imageUrls = Array.isArray(item.imageUrls)
          ? [
              ...new Set(
                item.imageUrls
                  .map((url) => url.trim())
                  .filter(Boolean)
              ),
            ]
          : typeof item.imageUrl === "string" && item.imageUrl.trim()
            ? [item.imageUrl.trim()]
            : [];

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

          // Save all images in the new array field.
          ...(imageUrls.length > 0
            ? { imageUrls }
            : {}),

          // Keep the first image in the old field for compatibility
          // with existing frontend pages and older request records.
          ...(imageUrls.length > 0
            ? { imageUrl: imageUrls[0] }
            : {}),
        };
      });

    const estimatedFee = Number(
      savedItems
        .reduce((total, item) => total + item.estimatedFee, 0)
        .toFixed(2)
    );

    const legacyFields =
      savedItems.length === 1
        ? {
            categoryId: savedItems[0].categoryId,
            categoryName: savedItems[0].categoryName,
            estimatedWeightKg: savedItems[0].estimatedWeightKg,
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
          ? { postalCode: pickupAddress.postalCode.trim() }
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

      ...(typeof description === "string" && description.trim()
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

    await notifyAdmins({
      type: "REQUEST_CREATED",
      title: "New pickup request",
      message: `A new pickup request (${requestNumber}) has been submitted by a customer.`,
      link: "/admin/requests",
      eventKey: `request-created:${result.insertedId.toString()}`,
      metadata: {
        requestId: result.insertedId.toString(),
        requestNumber,
        customerId: req.user.id,
        estimatedFee,
        city: pickupAddress.city.trim(),
      },
    });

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

// -----------------------------------------------------------------------------
// CUSTOMER: Get all requests belonging to the authenticated customer.
// -----------------------------------------------------------------------------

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
      .find({ customerId: req.user.id })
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

// -----------------------------------------------------------------------------
// CUSTOMER: Get one request belonging to the authenticated customer.
// -----------------------------------------------------------------------------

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

    const id = getValidRequestId(req, res);

    if (!id) return;

    const wasteRequest = await getWasteRequestCollection().findOne({
      _id: id,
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

// -----------------------------------------------------------------------------
// ADMIN: Get all requests with customer information and filters.
// -----------------------------------------------------------------------------

export const getAllWasteRequests = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const status =
      typeof req.query.status === "string"
        ? req.query.status
        : undefined;

    const paymentStatus =
      typeof req.query.paymentStatus === "string"
        ? req.query.paymentStatus
        : undefined;

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : "";

    const filter: {
      status?: WasteRequestStatus;
      paymentStatus?: PaymentStatus;
    } = {};

    if (status && status !== "ALL") {
      filter.status = status as WasteRequestStatus;
    }

    if (paymentStatus && paymentStatus !== "ALL") {
      filter.paymentStatus = paymentStatus as PaymentStatus;
    }

    const requests = await getWasteRequestCollection()
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();

    const customerIds = [
      ...new Set(
        requests
          .map((request) => request.customerId)
          .filter((id) => ObjectId.isValid(id))
      ),
    ].map((id) => new ObjectId(id));

    const customers =
      customerIds.length > 0
        ? await getDB()
            .collection("user")
            .find(
              {
                _id: { $in: customerIds },
                role: "customer",
              },
              {
                projection: {
                  name: 1,
                  email: 1,
                  phone: 1,
                  image: 1,
                },
              }
            )
            .toArray()
        : [];

    const customerMap = new Map(
      customers.map((customer) => [
        customer._id.toString(),
        {
          _id: customer._id,
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          image: customer.image,
        },
      ])
    );

    let results = requests.map((request) => ({
      ...request,
      customer: customerMap.get(request.customerId) ?? null,
    }));

    if (search) {
      const searchRegex = new RegExp(escapeRegex(search), "i");

      results = results.filter(
        (request) =>
          searchRegex.test(request.requestNumber ?? "") ||
          searchRegex.test(request.customer?.name ?? "") ||
          searchRegex.test(request.customer?.email ?? "")
      );
    }

    res.status(200).json({
      success: true,
      message: "Waste collection requests retrieved successfully.",
      data: results,
      total: results.length,
    });
  } catch (error) {
    console.error("Admin get waste requests error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve waste collection requests.",
    });
  }
};

// -----------------------------------------------------------------------------
// ADMIN: Get complete details of one request.
// -----------------------------------------------------------------------------

export const getWasteRequestByIdForAdmin = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = getValidRequestId(req, res);

    if (!id) return;

    const wasteRequest = await getWasteRequestCollection().findOne({
      _id: id,
    });

    if (!wasteRequest) {
      res.status(404).json({
        success: false,
        message: "Waste collection request not found.",
      });

      return;
    }

    const customer = await getCustomerDetails(
      wasteRequest.customerId
    );

    let operator = null;

    if (wasteRequest.operatorId) {
      const foundOperator = await getOperatorById(
        wasteRequest.operatorId
      );

      if (foundOperator) {
        operator = {
          _id: foundOperator._id,
          name: foundOperator.name,
          email: foundOperator.email,
          phone: foundOperator.phone,
          isActive: foundOperator.isActive,
        };
      }
    }

    res.status(200).json({
      success: true,
      message: "Waste collection request retrieved successfully.",
      data: {
        ...wasteRequest,
        customer,
        operator,
      },
    });
  } catch (error) {
    console.error("Admin get waste request details error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve waste request details.",
    });
  }
};

// -----------------------------------------------------------------------------
// ADMIN: Approve a request and assign an active operator.
// -----------------------------------------------------------------------------

export const approveWasteRequest = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = getValidRequestId(req, res);

    if (!id) return;

    const { operatorId, scheduledDate } = req.body;

    if (
      typeof operatorId !== "string" ||
      !ObjectId.isValid(operatorId)
    ) {
      res.status(400).json({
        success: false,
        message: "Please select a valid operator.",
      });

      return;
    }

    const wasteRequest = await getWasteRequestCollection().findOne({
      _id: id,
    });

    if (!wasteRequest) {
      res.status(404).json({
        success: false,
        message: "Waste collection request not found.",
      });

      return;
    }

    if (wasteRequest.status !== "REQUESTED") {
      res.status(409).json({
        success: false,
        message: "Only newly requested collections can be approved.",
      });

      return;
    }

    const operator = await getOperatorById(operatorId);

    if (!operator || operator.isActive !== true) {
      res.status(400).json({
        success: false,
        message: "The selected operator is inactive or unavailable.",
      });

      return;
    }

    let parsedScheduledDate: Date | undefined;

    if (scheduledDate !== undefined) {
      if (typeof scheduledDate !== "string") {
        res.status(400).json({
          success: false,
          message: "Invalid scheduled pickup date.",
        });

        return;
      }

      parsedScheduledDate = new Date(scheduledDate);

      if (Number.isNaN(parsedScheduledDate.getTime())) {
        res.status(400).json({
          success: false,
          message: "Invalid scheduled pickup date.",
        });

        return;
      }

      const scheduledDay = Date.UTC(
        parsedScheduledDate.getUTCFullYear(),
        parsedScheduledDate.getUTCMonth(),
        parsedScheduledDate.getUTCDate()
      );

      const today = new Date();

      const todayDay = Date.UTC(
        today.getUTCFullYear(),
        today.getUTCMonth(),
        today.getUTCDate()
      );

      if (scheduledDay < todayDay) {
        res.status(400).json({
          success: false,
          message: "Scheduled pickup date cannot be in the past.",
        });

        return;
      }
    }

    const now = new Date();

    const updateFields = {
      operatorId,
      status: parsedScheduledDate
        ? ("SCHEDULED" as const)
        : ("APPROVED" as const),
      updatedAt: now,
      ...(parsedScheduledDate
        ? { scheduledDate: parsedScheduledDate }
        : {}),
    };

    const result = await getWasteRequestCollection().updateOne(
      {
        _id: id,
        status: "REQUESTED",
      },
      {
        $set: updateFields,
      }
    );

    if (result.matchedCount === 0) {
      res.status(409).json({
        success: false,
        message:
          "This request has already been updated. Please refresh and try again.",
      });

      return;
    }

    const updatedRequest = await getWasteRequestCollection().findOne({
      _id: id,
    });

    const approvalEventKey = `request-approved:${id.toString()}`;

    await Promise.all([
      createNotification({
        recipientId: wasteRequest.customerId,
        recipientRole: "customer",
        type: "REQUEST_APPROVED",
        title: "Pickup request approved",
        message: parsedScheduledDate
          ? `Your pickup request (${wasteRequest.requestNumber}) has been approved and scheduled for ${parsedScheduledDate.toLocaleDateString("en-US")}.`
          : `Your pickup request (${wasteRequest.requestNumber}) has been approved. An operator has been assigned.`,
        link: "/customer/dashboard/requests",
        eventKey: approvalEventKey,
        metadata: {
          requestId: id.toString(),
          requestNumber: wasteRequest.requestNumber,
          operatorId,
          ...(parsedScheduledDate
            ? { scheduledDate: parsedScheduledDate }
            : {}),
        },
      }),

      createNotification({
        recipientId: operatorId,
        recipientRole: "operator",
        type: "REQUEST_ASSIGNED",
        title: "New pickup request assigned",
        message: `Request ${wasteRequest.requestNumber} has been assigned to you.`,
        link: "/operator/requests",
        eventKey: `request-assigned:${id.toString()}`,
        metadata: {
          requestId: id.toString(),
          requestNumber: wasteRequest.requestNumber,
          customerId: wasteRequest.customerId,
        },
      }),
    ]);

    res.status(200).json({
      success: true,
      message: "Request approved and operator assigned successfully.",
      data: updatedRequest,
    });
  } catch (error) {
    console.error("Approve waste request error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to approve waste collection request.",
    });
  }
};

// -----------------------------------------------------------------------------
// ADMIN: Reassign an operator before collection begins.
// -----------------------------------------------------------------------------

export const reassignWasteRequestOperator = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = getValidRequestId(req, res);

    if (!id) return;

    const { operatorId } = req.body;

    if (
      typeof operatorId !== "string" ||
      !ObjectId.isValid(operatorId)
    ) {
      res.status(400).json({
        success: false,
        message: "Please select a valid operator.",
      });

      return;
    }

    const wasteRequest = await getWasteRequestCollection().findOne({
      _id: id,
    });

    if (!wasteRequest) {
      res.status(404).json({
        success: false,
        message: "Waste collection request not found.",
      });

      return;
    }

    if (
      !["APPROVED", "SCHEDULED"].includes(wasteRequest.status) ||
      wasteRequest.collectionDate ||
      wasteRequest.paymentStatus === "PAID"
    ) {
      res.status(409).json({
        success: false,
        message:
          "The operator cannot be changed after collection has started or payment has been completed.",
      });

      return;
    }

    const operator = await getOperatorById(operatorId);

    if (!operator || operator.isActive !== true) {
      res.status(400).json({
        success: false,
        message: "The selected operator is inactive or unavailable.",
      });

      return;
    }

    const previousOperatorId = wasteRequest.operatorId;
    const operatorChanged = previousOperatorId !== operatorId;

    const result = await getWasteRequestCollection().updateOne(
      {
        _id: id,
        status: { $in: ["APPROVED", "SCHEDULED"] },
        collectionDate: { $exists: false },
        paymentStatus: { $ne: "PAID" },
      },
      {
        $set: {
          operatorId,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      res.status(409).json({
        success: false,
        message:
          "This request can no longer be reassigned. Please refresh and try again.",
      });

      return;
    }

    const updatedRequest = await getWasteRequestCollection().findOne({
      _id: id,
    });

    if (operatorChanged) {
      const reassignmentEventKey =
        `request-reassigned:${id.toString()}:${Date.now()}`;

      const notifications: Promise<void>[] = [
        createNotification({
          recipientId: operatorId,
          recipientRole: "operator",
          type: "REQUEST_REASSIGNED",
          title: "Pickup request assigned to you",
          message: `Request ${wasteRequest.requestNumber} has been assigned to you.`,
          link: "/operator/requests",
          eventKey: reassignmentEventKey,
          metadata: {
            requestId: id.toString(),
            requestNumber: wasteRequest.requestNumber,
          },
        }),

        createNotification({
          recipientId: wasteRequest.customerId,
          recipientRole: "customer",
          type: "REQUEST_REASSIGNED",
          title: "Pickup operator updated",
          message: `The operator assigned to your pickup request (${wasteRequest.requestNumber}) has been changed.`,
          link: "/customer/dashboard/requests",
          eventKey: reassignmentEventKey,
          metadata: {
            requestId: id.toString(),
            requestNumber: wasteRequest.requestNumber,
            operatorId,
          },
        }),
      ];

      if (
        previousOperatorId &&
        previousOperatorId !== operatorId
      ) {
        notifications.push(
          createNotification({
            recipientId: previousOperatorId,
            recipientRole: "operator",
            type: "REQUEST_REASSIGNED",
            title: "Pickup request reassigned",
            message: `Request ${wasteRequest.requestNumber} has been reassigned to another operator.`,
            link: "/operator/requests",
            eventKey: reassignmentEventKey,
            metadata: {
              requestId: id.toString(),
              requestNumber: wasteRequest.requestNumber,
              newOperatorId: operatorId,
            },
          })
        );
      }

      await Promise.all(notifications);
    }

    res.status(200).json({
      success: true,
      message: "Operator reassigned successfully.",
      data: updatedRequest,
    });
  } catch (error) {
    console.error("Reassign waste request operator error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to reassign operator.",
    });
  }
};

// -----------------------------------------------------------------------------
// ADMIN: Reject a newly requested collection with a reason.
// -----------------------------------------------------------------------------

export const rejectWasteRequest = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = getValidRequestId(req, res);

    if (!id) return;

    const { rejectionReason } = req.body;

    if (
      typeof rejectionReason !== "string" ||
      !rejectionReason.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "A rejection reason is required.",
      });

      return;
    }

    if (rejectionReason.trim().length < 5) {
      res.status(400).json({
        success: false,
        message: "The rejection reason must be at least 5 characters.",
      });

      return;
    }

    if (rejectionReason.trim().length > 500) {
      res.status(400).json({
        success: false,
        message: "The rejection reason cannot exceed 500 characters.",
      });

      return;
    }

    const result = await getWasteRequestCollection().updateOne(
      {
        _id: id,
        status: "REQUESTED",
      },
      {
        $set: {
          status: "REJECTED",
          rejectionReason: rejectionReason.trim(),
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      const existingRequest =
        await getWasteRequestCollection().findOne({ _id: id });

      if (!existingRequest) {
        res.status(404).json({
          success: false,
          message: "Waste collection request not found.",
        });

        return;
      }

      res.status(409).json({
        success: false,
        message: "Only newly requested collections can be rejected.",
      });

      return;
    }

    const updatedRequest = await getWasteRequestCollection().findOne({
      _id: id,
    });

    await createNotification({
      recipientId: updatedRequest!.customerId,
      recipientRole: "customer",
      type: "REQUEST_REJECTED",
      title: "Pickup request rejected",
      message: `Your pickup request (${updatedRequest!.requestNumber}) was rejected. Reason: ${rejectionReason.trim()}`,
      link: "/customer/dashboard/requests",
      eventKey: `request-rejected:${id.toString()}`,
      metadata: {
        requestId: id.toString(),
        requestNumber: updatedRequest!.requestNumber,
        rejectionReason: rejectionReason.trim(),
      },
    });

    res.status(200).json({
      success: true,
      message: "Waste collection request rejected successfully.",
      data: updatedRequest,
    });
  } catch (error) {
    console.error("Reject waste request error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to reject waste collection request.",
    });
  }
};

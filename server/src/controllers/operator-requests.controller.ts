
import type { Request, Response } from "express";
import { ObjectId } from "mongodb";

import { getDB } from "../config/db.js";
import { getWasteRequestCollection } from "../repositories/waste-request.repository.js";
import { getRecyclingCenterCollection } from "../repositories/recycling-center.repository.js";

import {
  createNotification,
  notifyAdmins,
} from "../services/notification.service.js";

import type {
  WasteRequestStatus,
  WasteRequestItem,
} from "../types/waste-request.types.js";

const allowedStatuses: WasteRequestStatus[] = [
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
];

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getCustomerDetails = async (customerId: string) => {
  if (!ObjectId.isValid(customerId)) return null;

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

  if (!customer) return null;

  return {
    _id: customer._id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    image: customer.image,
  };
};

const getAssignedRequest = async (
  req: Request,
  res: Response
) => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
    return null;
  }

  const id = req.params.id;

  if (typeof id !== "string" || !ObjectId.isValid(id)) {
    res.status(400).json({
      success: false,
      message: "Invalid waste request ID.",
    });
    return null;
  }

  const request = await getWasteRequestCollection().findOne({
    _id: new ObjectId(id),
    operatorId: req.user.id,
  });

  if (!request) {
    res.status(404).json({
      success: false,
      message: "Assigned waste collection request not found.",
    });
    return null;
  }

  return request;
};

// -----------------------------------------------------------------------------
// OPERATOR: Get requests assigned to the authenticated operator.
// GET /api/operators/requests
// -----------------------------------------------------------------------------

export const getMyAssignedRequests = async (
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

    const status =
      typeof req.query.status === "string"
        ? req.query.status.trim().toUpperCase()
        : "ALL";

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : "";

    if (
      status !== "ALL" &&
      !allowedStatuses.includes(status as WasteRequestStatus)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid request status filter.",
      });
      return;
    }

    const filter: {
      operatorId: string;
      status?: WasteRequestStatus;
    } = {
      operatorId: req.user.id,
    };

    if (status !== "ALL") {
      filter.status = status as WasteRequestStatus;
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
          searchRegex.test(request.customer?.email ?? "") ||
          searchRegex.test(request.address?.area ?? "") ||
          searchRegex.test(request.address?.city ?? "") ||
          searchRegex.test(request.address?.street ?? "")
      );
    }

    res.status(200).json({
      success: true,
      message: "Assigned waste collection requests retrieved successfully.",
      data: results,
      total: results.length,
    });
  } catch (error) {
    console.error("Get assigned operator requests error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve assigned waste collection requests.",
    });
  }
};

// -----------------------------------------------------------------------------
// OPERATOR: Get details of one assigned request.
// GET /api/operators/requests/:id
// -----------------------------------------------------------------------------

export const getMyAssignedRequestById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const wasteRequest = await getAssignedRequest(req, res);
    if (!wasteRequest) return;

    const customer = await getCustomerDetails(wasteRequest.customerId);

    res.status(200).json({
      success: true,
      message: "Assigned waste collection request retrieved successfully.",
      data: {
        ...wasteRequest,
        customer,
      },
    });
  } catch (error) {
    console.error("Get assigned operator request details error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve assigned request details.",
    });
  }
};

// -----------------------------------------------------------------------------
// OPERATOR: Schedule or reschedule an assigned pickup.
// PATCH /api/operators/requests/:id/schedule
// Body: { scheduledDate: string, scheduledTimeSlot: string }
// -----------------------------------------------------------------------------

export const scheduleAssignedRequest = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const wasteRequest = await getAssignedRequest(req, res);
    if (!wasteRequest) return;

    if (!["APPROVED", "SCHEDULED"].includes(wasteRequest.status)) {
      res.status(409).json({
        success: false,
        message: "Only approved or scheduled requests can be scheduled.",
      });
      return;
    }

    const { scheduledDate, scheduledTimeSlot } = req.body;

    if (typeof scheduledDate !== "string" || !scheduledDate.trim()) {
      res.status(400).json({
        success: false,
        message: "Please select a pickup date.",
      });
      return;
    }

    const parsedDate = new Date(scheduledDate);

    if (Number.isNaN(parsedDate.getTime())) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid pickup date.",
      });
      return;
    }

    const selectedDay = Date.UTC(
      parsedDate.getUTCFullYear(),
      parsedDate.getUTCMonth(),
      parsedDate.getUTCDate()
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
      typeof scheduledTimeSlot !== "string" ||
      !scheduledTimeSlot.trim() ||
      scheduledTimeSlot.trim().length > 100
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid pickup time slot.",
      });
      return;
    }

    const normalizedTimeSlot = scheduledTimeSlot.trim();

    const result = await getWasteRequestCollection().updateOne(
      {
        _id: wasteRequest._id,
        operatorId: req.user!.id,
        status: { $in: ["APPROVED", "SCHEDULED"] },
      },
      {
        $set: {
          status: "SCHEDULED",
          scheduledDate: parsedDate,
          scheduledTimeSlot: normalizedTimeSlot,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      res.status(409).json({
        success: false,
        message: "This request has changed. Refresh and try again.",
      });
      return;
    }

    const updatedRequest = await getWasteRequestCollection().findOne({
      _id: wasteRequest._id,
      operatorId: req.user!.id,
    });

    const scheduleEventKey =
      `request-scheduled:${wasteRequest._id!.toString()}:` +
      `${parsedDate.toISOString()}:${normalizedTimeSlot}`;

    await Promise.all([
      createNotification({
        recipientId: wasteRequest.customerId,
        recipientRole: "customer",
        type: "REQUEST_SCHEDULED",
        title: "Pickup scheduled",
        message:
          `Your pickup request (${wasteRequest.requestNumber}) ` +
          `has been scheduled for ${parsedDate.toLocaleDateString("en-US")}.`,
        link: "/customer/dashboard/requests",
        eventKey: scheduleEventKey,
        metadata: {
          requestId: wasteRequest._id!.toString(),
          requestNumber: wasteRequest.requestNumber,
          scheduledDate: parsedDate,
          scheduledTimeSlot: normalizedTimeSlot,
        },
      }),

      notifyAdmins({
        type: "REQUEST_SCHEDULED",
        title: "Pickup scheduled",
        message:
          `Request ${wasteRequest.requestNumber} has been scheduled ` +
          "by its assigned operator.",
        link: "/admin/requests",
        eventKey: scheduleEventKey,
        metadata: {
          requestId: wasteRequest._id!.toString(),
          requestNumber: wasteRequest.requestNumber,
        },
      }),
    ]);

    res.status(200).json({
      success: true,
      message: "Pickup scheduled successfully.",
      data: updatedRequest,
    });
  } catch (error) {
    console.error("Schedule operator pickup error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to schedule this pickup.",
    });
  }
};

// -----------------------------------------------------------------------------
// OPERATOR: Record actual weights and complete collection.
// PATCH /api/operators/requests/:id/collect
// -----------------------------------------------------------------------------

interface ActualWeightInput {
  categoryId: string;
  actualWeightKg: number;
}

export const recordAssignedRequestCollection = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const wasteRequest = await getAssignedRequest(req, res);
    if (!wasteRequest) return;

    if (wasteRequest.status !== "SCHEDULED") {
      res.status(409).json({
        success: false,
        message: "Only scheduled requests can be marked as collected.",
      });
      return;
    }

    const {
      items,
      actualWeightKg,
      collectionNotes,
      collectionProofImageUrl,
      collectionProofImageUrls,
    } = req.body;

    if (
      collectionNotes !== undefined &&
      (typeof collectionNotes !== "string" ||
        collectionNotes.length > 2000)
    ) {
      res.status(400).json({
        success: false,
        message: "Collection notes must not exceed 2,000 characters.",
      });
      return;
    }

    // Support multiple proof images and the older single-image field.
    let proofImageUrls: string[] = [];

    if (collectionProofImageUrls !== undefined) {
      if (
        !Array.isArray(collectionProofImageUrls) ||
        collectionProofImageUrls.length > 10 ||
        collectionProofImageUrls.some(
          (url: unknown) =>
            typeof url !== "string" ||
            !url.trim() ||
            url.length > 2000
        )
      ) {
        res.status(400).json({
          success: false,
          message: "Provide up to 10 valid collection proof image URLs.",
        });
        return;
      }

      proofImageUrls = collectionProofImageUrls.map(
        (url: string) => url.trim()
      );
    } else if (collectionProofImageUrl !== undefined) {
      if (
        typeof collectionProofImageUrl !== "string" ||
        !collectionProofImageUrl.trim() ||
        collectionProofImageUrl.length > 2000
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid collection proof image URL.",
        });
        return;
      }

      proofImageUrls = [collectionProofImageUrl.trim()];
    }

    let updatedItems: WasteRequestItem[] | undefined;
    let totalActualWeight = 0;
    let totalFinalFee = 0;

    if (Array.isArray(wasteRequest.items) && wasteRequest.items.length > 0) {
      if (!Array.isArray(items) || items.length !== wasteRequest.items.length) {
        res.status(400).json({
          success: false,
          message: "Provide an actual weight for every requested category.",
        });
        return;
      }

      const submittedWeights = new Map<string, number>();

      for (const entry of items as ActualWeightInput[]) {
        if (
          !entry ||
          typeof entry.categoryId !== "string" ||
          !ObjectId.isValid(entry.categoryId) ||
          typeof entry.actualWeightKg !== "number" ||
          !Number.isFinite(entry.actualWeightKg) ||
          entry.actualWeightKg < 0
        ) {
          res.status(400).json({
            success: false,
            message: "Every category must have a valid non-negative actual weight.",
          });
          return;
        }

        const categoryId = entry.categoryId.toLowerCase();

        if (submittedWeights.has(categoryId)) {
          res.status(400).json({
            success: false,
            message: "A category cannot be submitted more than once.",
          });
          return;
        }

        submittedWeights.set(categoryId, entry.actualWeightKg);
      }

      updatedItems = [];

      for (const item of wasteRequest.items) {
        const categoryId = item.categoryId.toString().toLowerCase();
        const actual = submittedWeights.get(categoryId);

        if (actual === undefined) {
          res.status(400).json({
            success: false,
            message: `Missing actual weight for ${item.categoryName}.`,
          });
          return;
        }

        if (
          typeof item.unitPrice !== "number" ||
          !Number.isFinite(item.unitPrice) ||
          item.unitPrice < 0
        ) {
          res.status(400).json({
            success: false,
            message: `Saved pricing is unavailable for ${item.categoryName}.`,
          });
          return;
        }

        const itemFinalFee = Number((actual * item.unitPrice).toFixed(2));

        totalActualWeight += actual;
        totalFinalFee += itemFinalFee;

        updatedItems.push({
          ...item,
          actualWeightKg: actual,
          finalFee: itemFinalFee,
        });
      }
    } else {
      // Backward compatibility for older single-category requests.
      if (
        typeof actualWeightKg !== "number" ||
        !Number.isFinite(actualWeightKg) ||
        actualWeightKg < 0
      ) {
        res.status(400).json({
          success: false,
          message: "Please provide a valid actual collected weight.",
        });
        return;
      }

      if (
        typeof wasteRequest.estimatedWeightKg !== "number" ||
        wasteRequest.estimatedWeightKg <= 0 ||
        typeof wasteRequest.estimatedFee !== "number"
      ) {
        res.status(400).json({
          success: false,
          message: "Saved pricing is unavailable for this request.",
        });
        return;
      }

      const savedUnitPrice =
        wasteRequest.estimatedFee / wasteRequest.estimatedWeightKg;

      totalActualWeight = actualWeightKg;
      totalFinalFee = Number(
        (actualWeightKg * savedUnitPrice).toFixed(2)
      );
    }

    if (totalActualWeight <= 0) {
      res.status(400).json({
        success: false,
        message: "The total collected weight must be greater than zero.",
      });
      return;
    }

    totalFinalFee = Number(totalFinalFee.toFixed(2));

    const updateFields: Record<string, unknown> = {
      status: "AWAITING_PAYMENT",
      actualWeightKg: totalActualWeight,
      finalFee: totalFinalFee,
      collectionDate: new Date(),
      paymentStatus: "UNPAID",
      updatedAt: new Date(),
    };

    if (updatedItems) {
      updateFields.items = updatedItems;
    }

    if (typeof collectionNotes === "string" && collectionNotes.trim()) {
      updateFields.collectionNotes = collectionNotes.trim();
    }

    if (proofImageUrls.length > 0) {
      updateFields.collectionProofImageUrls = proofImageUrls;
      updateFields.collectionProofImageUrl = proofImageUrls[0];
    }

    const result = await getWasteRequestCollection().updateOne(
      {
        _id: wasteRequest._id,
        operatorId: req.user!.id,
        status: "SCHEDULED",
      },
      {
        $set: updateFields,
      }
    );

    if (result.matchedCount === 0) {
      res.status(409).json({
        success: false,
        message: "This request has changed. Refresh and try again.",
      });
      return;
    }

    const updatedRequest = await getWasteRequestCollection().findOne({
      _id: wasteRequest._id,
      operatorId: req.user!.id,
    });

    const collectionEventKey =
      `request-collected:${wasteRequest._id!.toString()}`;

    await Promise.all([
      createNotification({
        recipientId: wasteRequest.customerId,
        recipientRole: "customer",
        type: "REQUEST_COLLECTED",
        title: "Waste collected successfully",
        message:
          `Your waste collection request (${wasteRequest.requestNumber}) ` +
          "has been collected. Please complete the pending payment.",
        link: "/customer/dashboard/requests",
        eventKey: collectionEventKey,
        metadata: {
          requestId: wasteRequest._id!.toString(),
          requestNumber: wasteRequest.requestNumber,
          actualWeightKg: totalActualWeight,
          finalFee: totalFinalFee,
        },
      }),

      notifyAdmins({
        type: "REQUEST_COLLECTED",
        title: "Collection completed",
        message:
          `Request ${wasteRequest.requestNumber} has been collected ` +
          "and is awaiting customer payment.",
        link: "/admin/requests",
        eventKey: collectionEventKey,
        metadata: {
          requestId: wasteRequest._id!.toString(),
          requestNumber: wasteRequest.requestNumber,
          finalFee: totalFinalFee,
        },
      }),
    ]);

    res.status(200).json({
      success: true,
      message:
        "Collection recorded successfully. The request is awaiting customer payment.",
      data: updatedRequest,
    });
  } catch (error) {
    console.error("Record operator collection error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to record the waste collection.",
    });
  }
};

// -----------------------------------------------------------------------------
// OPERATOR: Record recycling processing for a paid request.
// PATCH /api/operators/requests/:id/process-recycling
// -----------------------------------------------------------------------------

interface RecyclingWeightInput {
  categoryId: string;
  recyclableWeightKg: number;
  nonRecyclableWeightKg: number;
}

export const processAssignedRequestRecycling = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const wasteRequest = await getAssignedRequest(req, res);
    if (!wasteRequest) return;

    if (
      wasteRequest.status !== "PAID" ||
      wasteRequest.paymentStatus !== "PAID"
    ) {
      res.status(409).json({
        success: false,
        message: "Only fully paid requests can be processed for recycling.",
      });
      return;
    }

    const { recyclingCenterId, items, recyclingNotes } = req.body;

    if (
      typeof recyclingCenterId !== "string" ||
      !ObjectId.isValid(recyclingCenterId)
    ) {
      res.status(400).json({
        success: false,
        message: "Please select a valid recycling center.",
      });
      return;
    }

    if (
      recyclingNotes !== undefined &&
      (typeof recyclingNotes !== "string" ||
        recyclingNotes.length > 2000)
    ) {
      res.status(400).json({
        success: false,
        message: "Recycling notes must not exceed 2,000 characters.",
      });
      return;
    }

    if (!Array.isArray(wasteRequest.items) || wasteRequest.items.length === 0) {
      res.status(400).json({
        success: false,
        message: "This request has no category-wise items to process.",
      });
      return;
    }

    if (!Array.isArray(items) || items.length !== wasteRequest.items.length) {
      res.status(400).json({
        success: false,
        message: "Provide recycling weights for every requested category.",
      });
      return;
    }

    // Confirm that the selected recycling center exists and is active.
    const center = await getRecyclingCenterCollection().findOne({
      _id: new ObjectId(recyclingCenterId),
      isActive: true,
    });

    if (!center) {
      res.status(404).json({
        success: false,
        message: "The selected recycling center is unavailable or inactive.",
      });
      return;
    }

    const submittedWeights = new Map<string, RecyclingWeightInput>();

    for (const entry of items as RecyclingWeightInput[]) {
      if (
        !entry ||
        typeof entry.categoryId !== "string" ||
        !ObjectId.isValid(entry.categoryId) ||
        typeof entry.recyclableWeightKg !== "number" ||
        !Number.isFinite(entry.recyclableWeightKg) ||
        entry.recyclableWeightKg < 0 ||
        typeof entry.nonRecyclableWeightKg !== "number" ||
        !Number.isFinite(entry.nonRecyclableWeightKg) ||
        entry.nonRecyclableWeightKg < 0
      ) {
        res.status(400).json({
          success: false,
          message: "Every category must have valid non-negative recycling weights.",
        });
        return;
      }

      const categoryId = entry.categoryId.toLowerCase();

      if (submittedWeights.has(categoryId)) {
        res.status(400).json({
          success: false,
          message: "A category cannot be submitted more than once.",
        });
        return;
      }

      submittedWeights.set(categoryId, entry);
    }

    const processedItems: WasteRequestItem[] = [];

    for (const item of wasteRequest.items) {
      const categoryId = item.categoryId.toString().toLowerCase();
      const submitted = submittedWeights.get(categoryId);

      if (!submitted) {
        res.status(400).json({
          success: false,
          message: `Missing recycling weights for ${item.categoryName}.`,
        });
        return;
      }

      if (
        typeof item.actualWeightKg !== "number" ||
        !Number.isFinite(item.actualWeightKg) ||
        item.actualWeightKg < 0
      ) {
        res.status(400).json({
          success: false,
          message: `Actual collected weight is unavailable for ${item.categoryName}.`,
        });
        return;
      }

      const totalProcessedWeight = Number(
        (
          submitted.recyclableWeightKg +
          submitted.nonRecyclableWeightKg
        ).toFixed(3)
      );

      const actualWeight = Number(item.actualWeightKg.toFixed(3));

      if (Math.abs(totalProcessedWeight - actualWeight) > 0.001) {
        res.status(400).json({
          success: false,
          message:
            `Recyclable and non-recyclable weights for ${item.categoryName} ` +
            `must total ${actualWeight} kg.`,
        });
        return;
      }

      processedItems.push({
        ...item,
        recyclableWeightKg: submitted.recyclableWeightKg,
        nonRecyclableWeightKg: submitted.nonRecyclableWeightKg,
        recyclingStatus: "PROCESSED",
      });
    }

    const updateFields: Record<string, unknown> = {
      items: processedItems,
      recyclingCenterId: new ObjectId(recyclingCenterId),
      recyclingNotes:
        typeof recyclingNotes === "string"
          ? recyclingNotes.trim()
          : "",
      status: "COMPLETED",
      updatedAt: new Date(),
    };

    // Use a conditional update to prevent duplicate or concurrent processing.
    const result = await getWasteRequestCollection().updateOne(
      {
        _id: wasteRequest._id,
        operatorId: req.user!.id,
        status: "PAID",
        paymentStatus: "PAID",
      },
      {
        $set: updateFields,
      }
    );

    if (result.matchedCount === 0) {
      res.status(409).json({
        success: false,
        message:
          "This request has changed or has already been processed. Refresh and try again.",
      });
      return;
    }

    const updatedRequest = await getWasteRequestCollection().findOne({
      _id: wasteRequest._id,
      operatorId: req.user!.id,
    });

    const recyclingEventKey =
      `recycling-completed:${wasteRequest._id!.toString()}`;

    await Promise.all([
      createNotification({
        recipientId: wasteRequest.customerId,
        recipientRole: "customer",
        type: "RECYCLING_COMPLETED",
        title: "Recycling completed",
        message:
          `Recycling processing for your request (${wasteRequest.requestNumber}) ` +
          "has been completed successfully.",
        link: "/customer/dashboard/requests",
        eventKey: recyclingEventKey,
        metadata: {
          requestId: wasteRequest._id!.toString(),
          requestNumber: wasteRequest.requestNumber,
          recyclingCenterId,
        },
      }),

      notifyAdmins({
        type: "RECYCLING_COMPLETED",
        title: "Recycling completed",
        message:
          `Request ${wasteRequest.requestNumber} has completed ` +
          "recycling processing.",
        link: "/admin/requests",
        eventKey: recyclingEventKey,
        metadata: {
          requestId: wasteRequest._id!.toString(),
          requestNumber: wasteRequest.requestNumber,
          recyclingCenterId,
        },
      }),
    ]);

    res.status(200).json({
      success: true,
      message: "Recycling processing completed successfully.",
      data: updatedRequest,
    });
  } catch (error) {
    console.error("Process operator recycling error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to process this recycling request.",
    });
  }
};


import type { Request, Response } from "express";
import { ObjectId } from "mongodb";

import { getDB } from "../config/db.js";
import { getWasteRequestCollection } from "../repositories/waste-request.repository.js";

import type {
  WasteRequestStatus,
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
// OPERATOR: Get details of one request assigned to the authenticated operator.
// GET /api/operators/requests/:id
// -----------------------------------------------------------------------------

export const getMyAssignedRequestById = async (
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
      operatorId: req.user.id,
    });

    if (!wasteRequest) {
      res.status(404).json({
        success: false,
        message: "Assigned waste collection request not found.",
      });
      return;
    }

    const customer = await getCustomerDetails(
      wasteRequest.customerId
    );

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

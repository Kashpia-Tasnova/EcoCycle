
import type { Request, Response } from "express";

import { getWasteRequestCollection } from "../repositories/waste-request.repository.js";

const COLLECTION_STATUSES = [
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
] as const;

const roundWeight = (weight: number): number =>
  Number(weight.toFixed(2));

export const getOperatorDashboard = async (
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

    // Only retrieve requests assigned to the authenticated operator.
    const requests = await getWasteRequestCollection()
      .find({ operatorId: req.user.id })
      .sort({ createdAt: -1 })
      .toArray();

    const totalAssigned = requests.length;

    const newAssigned = requests.filter(
      (request) => request.status === "APPROVED"
    ).length;

    const scheduledPickups = requests.filter(
      (request) => request.status === "SCHEDULED"
    ).length;

    const collectedRequests = requests.filter((request) =>
      COLLECTION_STATUSES.includes(
        request.status as (typeof COLLECTION_STATUSES)[number]
      )
    );

    const completedRequests = requests.filter(
      (request) => request.status === "COMPLETED"
    ).length;

    // Calculate actual collected weight without substituting estimates.
    const totalCollectedWeightKg = collectedRequests.reduce(
      (total, request) => {
        if (
          typeof request.actualWeightKg === "number" &&
          Number.isFinite(request.actualWeightKg)
        ) {
          return total + request.actualWeightKg;
        }

        if (Array.isArray(request.items)) {
          return (
            total +
            request.items.reduce(
              (itemTotal, item) =>
                itemTotal +
                (typeof item.actualWeightKg === "number" &&
                Number.isFinite(item.actualWeightKg)
                  ? item.actualWeightKg
                  : 0),
              0
            )
          );
        }

        return total;
      },
      0
    );

    // Build the last six months of collection statistics.
    const now = new Date();

    const monthlyCollections = Array.from(
      { length: 6 },
      (_, index) => {
        const monthDate = new Date(
          now.getFullYear(),
          now.getMonth() - (5 - index),
          1
        );

        return {
          month: monthDate.toLocaleString("en-US", {
            month: "short",
          }),
          year: monthDate.getFullYear(),
          requestCount: 0,
          collectedWeightKg: 0,
          monthKey: `${monthDate.getFullYear()}-${String(
            monthDate.getMonth() + 1
          ).padStart(2, "0")}`,
        };
      }
    );

    const monthlyMap = new Map(
      monthlyCollections.map((month) => [
        month.monthKey,
        month,
      ])
    );

    for (const request of collectedRequests) {
      if (!(request.collectionDate instanceof Date)) {
        continue;
      }

      const date = request.collectionDate;

      const monthKey = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;

      const month = monthlyMap.get(monthKey);

      if (!month) continue;

      month.requestCount += 1;

      const actualWeight =
        typeof request.actualWeightKg === "number" &&
        Number.isFinite(request.actualWeightKg)
          ? request.actualWeightKg
          : Array.isArray(request.items)
            ? request.items.reduce(
                (total, item) =>
                  total +
                  (typeof item.actualWeightKg === "number" &&
                  Number.isFinite(item.actualWeightKg)
                    ? item.actualWeightKg
                    : 0),
                0
              )
            : 0;

      month.collectedWeightKg += actualWeight;
    }

    // Build waste category distribution from collected requests.
    const categoryMap = new Map<
      string,
      {
        categoryName: string;
        requestCount: number;
        collectedWeightKg: number;
      }
    >();

    for (const request of collectedRequests) {
      if (Array.isArray(request.items) && request.items.length > 0) {
        for (const item of request.items) {
          const categoryName = item.categoryName || "Other";

          const existing = categoryMap.get(categoryName) ?? {
            categoryName,
            requestCount: 0,
            collectedWeightKg: 0,
          };

          existing.requestCount += 1;

          if (
            typeof item.actualWeightKg === "number" &&
            Number.isFinite(item.actualWeightKg)
          ) {
            existing.collectedWeightKg += item.actualWeightKg;
          }

          categoryMap.set(categoryName, existing);
        }
      } else if (request.categoryName) {
        const categoryName = request.categoryName;

        const existing = categoryMap.get(categoryName) ?? {
          categoryName,
          requestCount: 0,
          collectedWeightKg: 0,
        };

        existing.requestCount += 1;

        if (
          typeof request.actualWeightKg === "number" &&
          Number.isFinite(request.actualWeightKg)
        ) {
          existing.collectedWeightKg += request.actualWeightKg;
        }

        categoryMap.set(categoryName, existing);
      }
    }

    const categoryDistribution = Array.from(
      categoryMap.values()
    )
      .map((category) => ({
        ...category,
        collectedWeightKg: roundWeight(
          category.collectedWeightKg
        ),
      }))
      .sort(
        (a, b) =>
          b.collectedWeightKg - a.collectedWeightKg
      );

    // Return a small list for the dashboard's recent activity section.
    const recentRequests = requests.slice(0, 5).map((request) => ({
      id: request._id?.toString(),
      requestNumber: request.requestNumber ?? "N/A",
      status: request.status,
      preferredDate: request.preferredDate,
      preferredTimeSlot: request.preferredTimeSlot,
      scheduledDate: request.scheduledDate ?? null,
      collectionDate: request.collectionDate ?? null,
      address: request.address,
      items: request.items ?? [],
      categoryName: request.categoryName ?? null,
      estimatedWeightKg: request.estimatedWeightKg ?? null,
      actualWeightKg: request.actualWeightKg ?? null,
      createdAt: request.createdAt,
    }));

    res.status(200).json({
      success: true,
      message: "Operator dashboard retrieved successfully.",
      data: {
        statistics: {
          totalAssigned,
          newAssigned,
          scheduledPickups,
          collectedRequests: collectedRequests.length,
          completedRequests,
          totalCollectedWeightKg: roundWeight(
            totalCollectedWeightKg
          ),
        },
        charts: {
          monthlyCollections: monthlyCollections.map(
            ({ month, year, requestCount, collectedWeightKg }) => ({
              month,
              year,
              requestCount,
              collectedWeightKg: roundWeight(
                collectedWeightKg
              ),
            })
          ),
          categoryDistribution,
        },
        recentRequests,
      },
    });
  } catch (error) {
    console.error("Get operator dashboard error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve operator dashboard.",
    });
  }
};

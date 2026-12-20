
import { getDB } from "../config/db.js";

const REQUEST_STATUSES = [
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
] as const;

export interface DashboardChartItem {
  label: string;
  value: number;
}

export const getAdminDashboardStats = async () => {
  const db = getDB();

  const usersCollection = db.collection("user");
  const requestsCollection = db.collection("wasteRequests");

  // Calculate the six monthly request periods, including the current month.
  const now = new Date();

  const firstMonth = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)
  );

  const [
    totalCustomers,
    totalOperators,
    totalRequests,
    pendingRequests,
    scheduledPickups,
    completedRequests,
    collectedWeightResult,
    monthlyRequestResult,
    categoryResult,
    statusResult,
  ] = await Promise.all([
    usersCollection.countDocuments({ role: "customer" }),

    usersCollection.countDocuments({ role: "operator" }),

    requestsCollection.countDocuments({}),

    requestsCollection.countDocuments({
      status: "REQUESTED",
    }),

    requestsCollection.countDocuments({
      status: "SCHEDULED",
    }),

    requestsCollection.countDocuments({
      status: "COMPLETED",
    }),

    // Only count actual weights recorded after collection.
    requestsCollection
      .aggregate([
        {
          $match: {
            status: {
              $in: [
                "COLLECTED",
                "AWAITING_PAYMENT",
                "PAID",
                "COMPLETED",
              ],
            },
            actualWeightKg: {
              $type: "number",
            },
          },
        },
        {
          $group: {
            _id: null,
            total: {
              $sum: "$actualWeightKg",
            },
          },
        },
      ])
      .toArray(),

    // Requests created during the last six calendar months.
    requestsCollection
      .aggregate([
        {
          $match: {
            createdAt: {
              $gte: firstMonth,
              $lte: now,
            },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m",
                date: "$createdAt",
                timezone: "UTC",
              },
            },
            total: {
              $sum: 1,
            },
          },
        },
        {
          $sort: {
            _id: 1,
          },
        },
      ])
      .toArray(),

    // Distribution of requests by waste category.
    requestsCollection
      .aggregate([
        {
          $group: {
            _id: "$categoryName",
            total: {
              $sum: 1,
            },
          },
        },
        {
          $sort: {
            total: -1,
          },
        },
      ])
      .toArray(),

    // Request status distribution.
    requestsCollection
      .aggregate([
        {
          $group: {
            _id: "$status",
            total: {
              $sum: 1,
            },
          },
        },
      ])
      .toArray(),
  ]);

  // Fill missing months with zero so the chart always has six periods.
  const monthlyRequestMap = new Map<string, number>();

  for (const item of monthlyRequestResult) {
    monthlyRequestMap.set(item._id, item.total);
  }

  const monthlyRequests: DashboardChartItem[] = [];

  for (let i = 0; i < 6; i++) {
    const month = new Date(
      Date.UTC(
        firstMonth.getUTCFullYear(),
        firstMonth.getUTCMonth() + i,
        1
      )
    );

    const key = [
      month.getUTCFullYear(),
      String(month.getUTCMonth() + 1).padStart(2, "0"),
    ].join("-");

    monthlyRequests.push({
      label: key,
      value: monthlyRequestMap.get(key) ?? 0,
    });
  }

  const categoryDistribution: DashboardChartItem[] =
    categoryResult
      .filter(
        (item) =>
          typeof item._id === "string" && item._id.trim()
      )
      .map((item) => ({
        label: item._id,
        value: item.total,
      }));

  const statusMap = new Map<string, number>();

  for (const item of statusResult) {
    if (typeof item._id === "string") {
      statusMap.set(item._id, item.total);
    }
  }

  const requestStatusDistribution: DashboardChartItem[] =
    REQUEST_STATUSES.map((status) => ({
      label: status,
      value: statusMap.get(status) ?? 0,
    }));

  const totalWasteCollected = Number(
    (collectedWeightResult[0]?.total ?? 0).toFixed(2)
  );

  return {
    summary: {
      totalCustomers,
      totalOperators,
      totalRequests,
      pendingRequests,
      scheduledPickups,
      completedRequests,
      totalWasteCollected,

      // These values remain null until their source records exist.
      totalRecycledWaste: null,
      totalRevenue: null,
    },

    availability: {
      totalCustomers: true,
      totalOperators: true,
      totalRequests: true,
      pendingRequests: true,
      scheduledPickups: true,
      completedRequests: true,
      totalWasteCollected: true,
      totalRecycledWaste: false,
      totalRevenue: false,
    },

    charts: {
      monthlyRequests: {
        available: true,
        data: monthlyRequests,
      },

      monthlyRevenue: {
        available: false,
        data: [],
        message:
          "Revenue statistics will be available after the payment module is implemented.",
      },

      categoryDistribution: {
        available: true,
        data: categoryDistribution,
      },

      recycledVsNonRecycled: {
        available: false,
        data: [],
        message:
          "Recycling statistics will be available after collection recycling records are implemented.",
      },

      requestStatusDistribution: {
        available: true,
        data: requestStatusDistribution,
      },
    },
  };
};

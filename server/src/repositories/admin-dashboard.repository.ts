
import { getDB } from "../config/db.js";
import type { PaymentRecord } from "../types/payment.types.js";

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

interface MonthlyResult {
  _id: string;
  total: number;
}

interface WeightResult {
  recyclable: number;
  nonRecyclable: number;
}

const roundToTwo = (value: number): number =>
  Number(value.toFixed(2));

export const getAdminDashboardStats = async () => {
  const db = getDB();

  const usersCollection = db.collection("user");
  const requestsCollection = db.collection("wasteRequests");
  const paymentsCollection =
    db.collection<PaymentRecord>("payments");

  const now = new Date();

  // Six calendar months, including the current month.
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
    totalRevenueResult,
    monthlyRevenueResult,
    recyclingResult,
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

    // Total actual waste collected.
    requestsCollection
      .aggregate<{ total: number }>([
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

    // Monthly pickup requests.
    requestsCollection
      .aggregate<MonthlyResult>([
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

    // Waste category distribution.
    requestsCollection
      .aggregate<{ _id: string; total: number }>([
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
      .aggregate<{ _id: string; total: number }>([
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

    // Total revenue from successful Stripe payments.
    paymentsCollection
      .aggregate<{ total: number }>([
        {
          $match: {
            status: "PAID",
          },
        },
        {
          $group: {
            _id: null,
            total: {
              $sum: "$amount",
            },
          },
        },
      ])
      .toArray(),

    // Monthly revenue from successful payments.
    // Use paidAt, with updatedAt as a fallback.
    paymentsCollection
      .aggregate<MonthlyResult>([
        {
          $match: {
            status: "PAID",
          },
        },
        {
          $addFields: {
            revenueDate: {
              $ifNull: ["$paidAt", "$updatedAt"],
            },
          },
        },
        {
          $match: {
            revenueDate: {
              $type: "date",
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
                date: "$revenueDate",
                timezone: "UTC",
              },
            },
            total: {
              $sum: "$amount",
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

    // Recycling weights recorded by operators.
    // Recycling is completed when a request reaches COMPLETED.
    requestsCollection
      .aggregate<WeightResult>([
        {
          $match: {
            status: "COMPLETED",
            items: {
              $exists: true,
              $ne: [],
            },
          },
        },
        {
          $unwind: "$items",
        },
        {
          $group: {
            _id: null,
            recyclable: {
              $sum: {
                $cond: [
                  {
                    $isNumber: "$items.recyclableWeightKg",
                  },
                  "$items.recyclableWeightKg",
                  0,
                ],
              },
            },
            nonRecyclable: {
              $sum: {
                $cond: [
                  {
                    $isNumber: "$items.nonRecyclableWeightKg",
                  },
                  "$items.nonRecyclableWeightKg",
                  0,
                ],
              },
            },
          },
        },
      ])
      .toArray(),
  ]);

  // ---------------------------------------------------------------------------
  // Monthly requests
  // ---------------------------------------------------------------------------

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

  // ---------------------------------------------------------------------------
  // Monthly revenue
  // ---------------------------------------------------------------------------

  const monthlyRevenueMap = new Map<string, number>();

  for (const item of monthlyRevenueResult) {
    monthlyRevenueMap.set(
      item._id,
      roundToTwo(item.total)
    );
  }

  const monthlyRevenue: DashboardChartItem[] = [];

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

    monthlyRevenue.push({
      label: key,
      value: monthlyRevenueMap.get(key) ?? 0,
    });
  }

  // ---------------------------------------------------------------------------
  // Category distribution
  // ---------------------------------------------------------------------------

  const categoryDistribution: DashboardChartItem[] =
    categoryResult
      .filter(
        (item) =>
          typeof item._id === "string" &&
          item._id.trim().length > 0
      )
      .map((item) => ({
        label: item._id,
        value: item.total,
      }));

  // ---------------------------------------------------------------------------
  // Request status distribution
  // ---------------------------------------------------------------------------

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

  // ---------------------------------------------------------------------------
  // Waste collection totals
  // ---------------------------------------------------------------------------

  const totalWasteCollected = roundToTwo(
    collectedWeightResult[0]?.total ?? 0
  );

  // ---------------------------------------------------------------------------
  // Revenue totals
  // ---------------------------------------------------------------------------

  const totalRevenue = roundToTwo(
    totalRevenueResult[0]?.total ?? 0
  );

  // ---------------------------------------------------------------------------
  // Recycling totals
  // ---------------------------------------------------------------------------

  const totalRecycledWaste = roundToTwo(
    recyclingResult[0]?.recyclable ?? 0
  );

  const totalNonRecycledWaste = roundToTwo(
    recyclingResult[0]?.nonRecyclable ?? 0
  );

  const recycledVsNonRecycled: DashboardChartItem[] = [
    {
      label: "Recyclable",
      value: totalRecycledWaste,
    },
    {
      label: "Non-Recyclable",
      value: totalNonRecycledWaste,
    },
  ];

  return {
    summary: {
      totalCustomers,
      totalOperators,
      totalRequests,
      pendingRequests,
      scheduledPickups,
      completedRequests,
      totalWasteCollected,
      totalRecycledWaste,
      totalRevenue,
    },

    availability: {
      totalCustomers: true,
      totalOperators: true,
      totalRequests: true,
      pendingRequests: true,
      scheduledPickups: true,
      completedRequests: true,
      totalWasteCollected: true,
      totalRecycledWaste: true,
      totalRevenue: true,
    },

    charts: {
      monthlyRequests: {
        available: true,
        data: monthlyRequests,
      },

      monthlyRevenue: {
        available: true,
        data: monthlyRevenue,
      },

      categoryDistribution: {
        available: true,
        data: categoryDistribution,
      },

      recycledVsNonRecycled: {
        available: true,
        data: recycledVsNonRecycled,
      },

      requestStatusDistribution: {
        available: true,
        data: requestStatusDistribution,
      },
    },
  };
};

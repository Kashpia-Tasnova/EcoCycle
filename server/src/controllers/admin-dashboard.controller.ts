
import type { Request, Response } from "express";

import { getAdminDashboardStats } from "../repositories/admin-dashboard.repository.js";

export const getAdminDashboard = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const stats = await getAdminDashboardStats();

    res.status(200).json({
      success: true,
      message: "Admin dashboard statistics retrieved successfully.",
      data: stats,
    });
  } catch (error) {
    console.error("Get admin dashboard statistics error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve Admin dashboard statistics.",
    });
  }
};

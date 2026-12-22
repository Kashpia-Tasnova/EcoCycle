
import "dotenv/config";

import dns from "node:dns";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { toNodeHandler } from "better-auth/node";
import type { Db } from "mongodb";

import { createAuth } from "./config/auth.js";

import categoryRoutes from "./routes/category.routes.js";
import uploadRoutes from "./routes/upload.routes.js";
import userRoutes from "./routes/user.routes.js";
import wasteRequestRoutes from "./routes/waste-request.routes.js";
import adminDashboardRoutes from "./routes/admin-dashboard.routes.js";
import serviceAreaRoutes from "./routes/service-area.routes.js";
import operatorRoutes from "./routes/operator.routes.js";
import recyclingCenterRoutes from "./routes/recycling-center.routes.js";
import paymentRoutes from "./routes/payment.routes.js";

const app = express();

const PORT = process.env.PORT || 5000;

dns.setServers(["8.8.8.8", "1.1.1.1"]);

const cleanupOrphanedAuthRecords = async (db: Db): Promise<void> => {
  const users = db.collection("user");
  const accounts = db.collection("account");
  const sessions = db.collection("session");

  const existingUserIds = await users.distinct("_id");

  const accountResult = await accounts.deleteMany({
    userId: {
      $exists: true,
      $ne: null,
      $nin: existingUserIds,
    },
  });

  const sessionResult = await sessions.deleteMany({
    userId: {
      $exists: true,
      $ne: null,
      $nin: existingUserIds,
    },
  });

  console.log("Authentication database cleanup completed.");
  console.log(`Orphaned accounts removed: ${accountResult.deletedCount}`);
  console.log(`Orphaned sessions removed: ${sessionResult.deletedCount}`);
};

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);

app.use(helmet());
app.use(morgan("dev"));

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "EcoCycle API is running!",
  });
});

const startServer = async () => {
  try {
    const { connectDB } = await import("./config/db.js");
    const db = await connectDB();

    await cleanupOrphanedAuthRecords(db);

    const auth = createAuth(db);

    app.all(
      "/api/auth/callback/google",
      async (_req, _res, next) => {
        try {
          console.log(
            "Checking authentication records before Google OAuth callback..."
          );
          await cleanupOrphanedAuthRecords(db);
          next();
        } catch (error) {
          console.error(
            "Google OAuth authentication cleanup failed:",
            error
          );
          next(error);
        }
      }
    );

    app.all("/api/auth/{*any}", toNodeHandler(auth));

    // IMPORTANT:
    // Payment routes must be mounted before the global JSON parser.
    // The Stripe webhook requires the raw request body for signature
    // verification. Payment routes handle their own JSON parsing.
    app.use("/api/payments", paymentRoutes);

    // Global JSON parser for the remaining application routes.
    app.use(express.json());

    app.use("/api/users", userRoutes);
    app.use("/api/categories", categoryRoutes);
    app.use("/api/uploads", uploadRoutes);
    app.use("/api/waste-requests", wasteRequestRoutes);
    app.use("/api/admin/dashboard", adminDashboardRoutes);
    app.use("/api/service-areas", serviceAreaRoutes);
    app.use("/api/operators", operatorRoutes);
    app.use("/api/recycling-centers", recyclingCenterRoutes);

    app.listen(PORT, () => {
      console.log(`EcoCycle server running on port ${PORT}`);
      console.log("Better Auth is configured.");
      console.log("JWT authentication is configured.");
      console.log("User routes are configured.");
      console.log("Category routes are configured.");
      console.log("Cloudinary upload routes are configured.");
      console.log("Waste request routes are configured.");
      console.log("Admin dashboard statistics routes are configured.");
      console.log("Service area routes are configured.");
      console.log("Operator management routes are configured.");
      console.log("Recycling center management routes are configured.");
      console.log("Stripe payment routes are configured.");
      console.log("Stripe webhook is configured with raw-body parsing.");
    });
  } catch (error) {
    console.error("Failed to start EcoCycle server:", error);
    process.exit(1);
  }
};

void startServer();

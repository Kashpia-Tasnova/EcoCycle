
import "dotenv/config";

import dns from "node:dns";

// Use reliable DNS resolvers.
dns.setServers(["8.8.8.8", "1.1.1.1"]);

import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { toNodeHandler } from "better-auth/node";

import { connectDB, getDB } from "./config/db.js";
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
import aiRoutes from "./routes/ai.routes.js";
import notificationRoutes from "./routes/notification.routes.js";

import {
  createNotificationIndexes,
} from "./repositories/notification.repository.js";

const app = express();

const PORT = Number(process.env.PORT) || 5000;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

// --------------------------------------------------
// Global middleware
// --------------------------------------------------

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);

app.use(helmet());
app.use(morgan("dev"));

// --------------------------------------------------
// Root route
// --------------------------------------------------

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "EcoCycle API is running.",
  });
});

// --------------------------------------------------
// Start server
// --------------------------------------------------

const startServer = async () => {
  try {
    // Connect to MongoDB.
    await connectDB();

    console.log("MongoDB connected successfully.");

    // Initialize database.
    const db = getDB();

    // --------------------------------------------------
    // Initialize notification indexes
    // --------------------------------------------------

    await createNotificationIndexes();

    console.log("Notification indexes initialized successfully.");

    // --------------------------------------------------
    // Clean up orphaned authentication records
    // --------------------------------------------------

    const orphanedSessions = await db
      .collection("session")
      .deleteMany({
        userId: {
          $nin: await db
            .collection("user")
            .distinct("_id"),
        },
      });

    if (orphanedSessions.deletedCount > 0) {
      console.log(
        `Cleaned up ${orphanedSessions.deletedCount} orphaned authentication sessions.`
      );
    }

    // --------------------------------------------------
    // Initialize Better Auth
    // --------------------------------------------------

    const auth = createAuth(getDB());

    // Better Auth routes.
    app.all("/api/auth/{*any}", toNodeHandler(auth));

    // --------------------------------------------------
    // Stripe payment routes
    // IMPORTANT:
    // Keep these routes BEFORE express.json().
    // Stripe webhook requires the raw request body.
    // --------------------------------------------------

    app.use("/api/payments", paymentRoutes);

    // --------------------------------------------------
    // JSON middleware
    // --------------------------------------------------

    app.use(express.json());

    // --------------------------------------------------
    // API routes
    // --------------------------------------------------

    // Gemini AI assistant.
    app.use("/api/ai", aiRoutes);

    // User and profile routes.
    app.use("/api/users", userRoutes);

    // Notification center routes.
    app.use("/api/notifications", notificationRoutes);

    // Waste category routes.
    app.use("/api/categories", categoryRoutes);

    // File upload routes.
    app.use("/api/uploads", uploadRoutes);

    // Waste pickup request routes.
    app.use("/api/waste-requests", wasteRequestRoutes);

    // Admin dashboard routes.
    app.use("/api/admin/dashboard", adminDashboardRoutes);

    // Service area routes.
    app.use("/api/service-areas", serviceAreaRoutes);

    // Operator routes.
    app.use("/api/operators", operatorRoutes);

    // Recycling center routes.
    app.use("/api/recycling-centers", recyclingCenterRoutes);

    // --------------------------------------------------
    // Start Express server
    // --------------------------------------------------

    app.listen(PORT, () => {
      console.log("-----------------------------------------");
      console.log("EcoCycle API server started successfully.");
      console.log(`Server: http://localhost:${PORT}`);
      console.log(`Client: ${CLIENT_URL}`);
      console.log("-----------------------------------------");

      console.log("Better Auth routes are configured.");
      console.log("Stripe payment routes are configured.");
      console.log("Gemini AI assistant routes are configured.");
      console.log("User routes are configured.");
      console.log("Notification routes are configured.");
      console.log("Category routes are configured.");
      console.log("Upload routes are configured.");
      console.log("Waste request routes are configured.");
      console.log("Admin dashboard routes are configured.");
      console.log("Service area routes are configured.");
      console.log("Operator routes are configured.");
      console.log("Recycling center routes are configured.");
    });
  } catch (error) {
    console.error("Failed to start EcoCycle server:", error);
    process.exit(1);
  }
};

startServer();

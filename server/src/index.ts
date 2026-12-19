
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

const app = express();

const PORT = process.env.PORT || 5000;

dns.setServers(["8.8.8.8", "1.1.1.1"]);

/**
 * Remove authentication records that reference users
 * that no longer exist in the user collection.
 *
 * This handles manually deleted users in MongoDB Atlas.
 */
const cleanupOrphanedAuthRecords = async (
  db: Db
): Promise<void> => {
  const users = db.collection("user");
  const accounts = db.collection("account");
  const sessions = db.collection("session");

  // Get all existing user IDs.
  const existingUserIds = await users.distinct("_id");

  // Remove Google and other OAuth accounts with missing users.
  const accountResult = await accounts.deleteMany({
    userId: {
      $exists: true,
      $ne: null,
      $nin: existingUserIds,
    },
  });

  // Remove sessions with missing users.
  const sessionResult = await sessions.deleteMany({
    userId: {
      $exists: true,
      $ne: null,
      $nin: existingUserIds,
    },
  });

  console.log("Authentication database cleanup completed.");
  console.log(
    `Orphaned accounts removed: ${accountResult.deletedCount}`
  );
  console.log(
    `Orphaned sessions removed: ${sessionResult.deletedCount}`
  );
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

    // Run cleanup when the backend starts.
    await cleanupOrphanedAuthRecords(db);

    const auth = createAuth(db);

    /**
     * Run cleanup immediately before Better Auth processes
     * Google's OAuth callback.
     *
     * This means manually deleted Google users can register
     * again without restarting the backend.
     */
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

    // Better Auth routes.
    app.all("/api/auth/{*any}", toNodeHandler(auth));

    app.use(express.json());

    // Application routes.
    app.use("/api/categories", categoryRoutes);
    app.use("/api/uploads", uploadRoutes);

    app.listen(PORT, () => {
      console.log(`EcoCycle server running on port ${PORT}`);
      console.log("Better Auth is configured.");
      console.log("Cloudinary upload routes are configured.");
    });
  } catch (error) {
    console.error("Failed to start EcoCycle server:", error);
    process.exit(1);
  }
};

startServer();

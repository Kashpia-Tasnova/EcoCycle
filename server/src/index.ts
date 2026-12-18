
import "dotenv/config";

import dns from "node:dns";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { toNodeHandler } from "better-auth/node";

import { createAuth } from "./config/auth.js";
import categoryRoutes from "./routes/category.routes.js";

const app = express();

const PORT = process.env.PORT || 5000;

// Use Google's public DNS for Node.js
dns.setServers(["8.8.8.8", "1.1.1.1"]);

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);

app.use(helmet());
app.use(morgan("dev"));

// Health check endpoint
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "EcoCycle API is running!",
  });
});

// Start server after database connection
const startServer = async () => {
  try {
    const { connectDB } = await import("./config/db.js");

    // Connect to the existing EcoCycle database
    const db = await connectDB();

    // Initialize Better Auth with the existing database
    const auth = createAuth(db);

    // Better Auth handler must be mounted before express.json().
    // This syntax is for Express 5.
    app.all("/api/auth/{*any}", toNodeHandler(auth));

    // Body parsing middleware for the remaining Express APIs
    app.use(express.json());

    // Existing Categories API
    app.use("/api/categories", categoryRoutes);

    app.listen(PORT, () => {
      console.log(`EcoCycle server running on port ${PORT}`);
      console.log("Better Auth is configured.");
    });
  } catch (error) {
    console.error("Failed to start EcoCycle server:", error);
    process.exit(1);
  }
};

startServer();

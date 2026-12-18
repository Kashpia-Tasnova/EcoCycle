import "dotenv/config";

import dns from "node:dns";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import categoryRoutes from "./routes/category.routes.js";

const app = express();

const PORT = process.env.PORT || 5000;

// Use Google's public DNS for Node.js
dns.setServers(["8.8.8.8", "1.1.1.1"]);

// Middleware
app.use(cors());
app.use(helmet());
app.use(morgan("dev"));
app.use(express.json());

// Health check endpoint
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "EcoCycle API is running!",
  });
});

// Categories API routes
app.use("/api/categories", categoryRoutes);

// Start server after database connection
const startServer = async () => {
  try {
    // Import database module after configuring DNS
    const { connectDB } = await import("./config/db.js");

    await connectDB();

    app.listen(PORT, () => {
      console.log(`EcoCycle server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start EcoCycle server:", error);
    process.exit(1);
  }
};

startServer();

import "dotenv/config";

import dns from "node:dns";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { toNodeHandler } from "better-auth/node";

import { createAuth } from "./config/auth.js";
import categoryRoutes from "./routes/category.routes.js";
import uploadRoutes from "./routes/upload.routes.js";

const app = express();

const PORT = process.env.PORT || 5000;

dns.setServers(["8.8.8.8", "1.1.1.1"]);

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
    const auth = createAuth(db);

    app.all("/api/auth/{*any}", toNodeHandler(auth));

    app.use(express.json());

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

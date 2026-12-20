
import "dotenv/config";

import dns from "node:dns";
import { ObjectId } from "mongodb";
import { connectDB } from "../config/db.js";
import { createAuth } from "../config/auth.js";
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const createAdmin = async (): Promise<void> => {
  const name = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      "ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be configured in .env."
    );
  }

  if (password.length < 8) {
    throw new Error("Admin password must contain at least 8 characters.");
  }

  const db = await connectDB();
  const users = db.collection("user");

  const existingUser = await users.findOne({ email });

  if (existingUser) {
    if (existingUser.role === "admin") {
      console.log("This Admin account already exists. No changes made.");
      return;
    }

    throw new Error(
      "An account with this email already exists. No changes made. Use a new email address for initial Admin provisioning."
    );
  }

  const auth = createAuth(db);

  const result = await auth.api.signUpEmail({
    body: {
      name,
      email,
      password,
    },
  });

  // Convert Better Auth's string ID to MongoDB ObjectId.
  if (!ObjectId.isValid(result.user.id)) {
    throw new Error(
      "The created user ID is not a valid MongoDB ObjectId."
    );
  }

  const updateResult = await users.updateOne(
    { _id: new ObjectId(result.user.id) },
    {
      $set: {
        role: "admin",
        updatedAt: new Date(),
      },
    }
  );

  if (updateResult.matchedCount !== 1) {
    throw new Error(
      "Admin account was created, but its role could not be updated. Check the user collection before retrying."
    );
  }

  console.log("--------------------------------");
  console.log("Admin account created successfully!");
  console.log(`Admin email: ${email}`);
  console.log("Role: admin");
  console.log("--------------------------------");
};

createAdmin()
  .then(() => {
    process.exit(0);
  })
  .catch((error: unknown) => {
    console.error(
      "Admin provisioning failed:",
      error instanceof Error ? error.message : error
    );

    process.exit(1);
  });


import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import type { Db } from "mongodb";

export const createAuth = (db: Db) => {
  return betterAuth({
    appName: "EcoCycle",

    baseURL: process.env.BETTER_AUTH_URL,

    secret: process.env.BETTER_AUTH_SECRET,

    trustedOrigins: [
      process.env.CLIENT_URL || "http://localhost:3000",
    ],

    database: mongodbAdapter(db),

    emailAndPassword: {
      enabled: true,
    },

    user: {
      additionalFields: {
        // Every public registration automatically creates a Customer.
        role: {
          type: "string",
          required: false,
          defaultValue: "customer",
          input: false,
        },

        // Phone is optional in the authentication schema
        // because Google does not provide it automatically.
        // The normal registration form can still require it.
        phone: {
          type: "string",
          required: false,
          input: true,
        },

        // Cloudinary public ID for optional profile image management.
        imagePublicId: {
          type: "string",
          required: false,
          input: true,
        },
      },
    },

    socialProviders:
      process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            },
          }
        : {},

    plugins: [jwt()],
  });
};

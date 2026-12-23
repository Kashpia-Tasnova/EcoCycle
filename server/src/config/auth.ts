
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import type { Db } from "mongodb";

export const createAuth = (db: Db) => {
  const backendURL = process.env.BETTER_AUTH_URL;
  const clientURL =
    process.env.CLIENT_URL || "http://localhost:3000";

  const trustedOrigins = [
    clientURL,
    "http://localhost:3000",
    "https://ecocycle-client-pi.vercel.app",
  ];

  return betterAuth({
    appName: "EcoCycle",

    // Production backend URL.
    baseURL: backendURL,

    secret: process.env.BETTER_AUTH_SECRET,

    // Allow requests from the production frontend and local frontend.
    trustedOrigins: [...new Set(trustedOrigins)],

    database: mongodbAdapter(db),

    emailAndPassword: {
      enabled: true,
    },

    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "customer",
          input: false,
        },

        phone: {
          type: "string",
          required: false,
          input: true,
        },

        imagePublicId: {
          type: "string",
          required: false,
          input: true,
        },
      },
    },

    // Google login.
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

    plugins: [
      jwt({
        jwt: {
          definePayload: ({ user }) => ({
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            phone: user.phone,
            image: user.image,
          }),
        },
      }),
    ],
  });
};

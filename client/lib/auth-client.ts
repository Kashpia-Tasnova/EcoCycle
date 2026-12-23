
import { createAuthClient } from "better-auth/react";
import {
  inferAdditionalFields,
  jwtClient,
} from "better-auth/client/plugins";

export const authClient = createAuthClient({
  plugins: [
    inferAdditionalFields({
      user: {
        phone: {
          type: "string",
        },
        imagePublicId: {
          type: "string",
          required: false,
        },
      },
    }),

    jwtClient(),
  ],

  fetchOptions: {
    credentials: "include",
  },
});

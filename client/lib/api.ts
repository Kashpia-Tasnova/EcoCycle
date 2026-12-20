
import { authClient } from "@/lib/auth-client";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

/**
 * Sends an authenticated request to the EcoCycle backend.
 *
 * Retrieves a JWT from Better Auth and attaches it
 * as a Bearer token in the Authorization header.
 */
export const authenticatedFetch = async (
  path: string,
  options: RequestInit = {}
): Promise<Response> => {
  // Get a JWT using the current Better Auth session.
  const { data, error } = await authClient.token();

  if (error || !data?.token) {
    throw new Error(
      error?.message ||
        "Unable to retrieve authentication token. Please log in again."
    );
  }

  // Prepare request headers.
  const headers = new Headers(options.headers);

  headers.set("Authorization", `Bearer ${data.token}`);

  // Keep session cookies available for Better Auth.
  return fetch(
    `${API_URL}${path.startsWith("/") ? path : `/${path}`}`,
    {
      ...options,
      headers,
      credentials: "include",
    }
  );
};

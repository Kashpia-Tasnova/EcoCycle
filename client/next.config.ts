
import type { NextConfig } from "next";

const backendUrl =
  process.env.NODE_ENV === "development"
    ? "http://localhost:5000"
    : "https://ecocycle-server-mu.vercel.app";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;

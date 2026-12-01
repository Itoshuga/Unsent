import type { NextConfig } from "next";
import { getAppOrigins } from "./src/config/app-origins";

const trustedOrigins = getAppOrigins(process.env);

const config: NextConfig = {
  turbopack: { root: process.cwd() },
  poweredByHeader: false,
  reactStrictMode: true,
  allowedDevOrigins: [...trustedOrigins.hostnames],
  experimental: {
    serverActions: { allowedOrigins: [...trustedOrigins.hosts] },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};
export default config;

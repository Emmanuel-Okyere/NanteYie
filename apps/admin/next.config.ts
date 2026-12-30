import path from "node:path";
import type { NextConfig } from "next";

const root = path.join(import.meta.dirname, "../..");

const nextConfig: NextConfig = {
  env: { HEARSE_APP: "admin" },
  transpilePackages: ["@hearse/core"],
  turbopack: { root },
  outputFileTracingRoot: root,
  experimental: { serverActions: { bodySizeLimit: "12mb" } },
  serverExternalPackages: ["nodemailer", "cloudinary"],
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
        { key: "Referrer-Policy", value: "same-origin" },
      ],
    }];
  },
};

export default nextConfig;

import path from "node:path";
import type { NextConfig } from "next";

const root = path.join(import.meta.dirname, "../..");

const nextConfig: NextConfig = {
  env: { HEARSE_APP: "web" },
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
        // booking pages carry a private link in the address: never pass it on to other sites
        { key: "Referrer-Policy", value: "same-origin" },
      ],
    }];
  },
};

export default nextConfig;

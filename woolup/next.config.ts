import type { NextConfig } from "next";

// This folder is a complete project, even when it sits inside a larger repository.
const root = import.meta.dirname;

const config: NextConfig = {
  // `next start` and the self-contained Docker image need different output.
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  outputFileTracingRoot: root,
  turbopack: { root },
  poweredByHeader: false,
  agentRules: false,
  reactStrictMode: true,
  serverExternalPackages: ["sharp"],
  images: {
    formats: ["image/avif", "image/webp"],
    localPatterns: [{ pathname: "/images/**" }, { pathname: "/media/public/**" }],
    qualities: [75, 85],
  },
  experimental: {
    agentUpgrade: false,
    // Listing photos are uploaded one by one through /api/uploads, not through actions.
    serverActions: { bodySizeLimit: "1mb" },
    proxyClientMaxBodySize: "14mb",
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default config;

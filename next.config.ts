import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/api-docs",
        destination: "/tools",
        permanent: true,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  // Empty turbopack config to satisfy Next.js 16
  turbopack: {},
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Avatares servidos pelo Clerk.
    remotePatterns: [{ protocol: "https", hostname: "img.clerk.com" }],
  },
};

export default nextConfig;

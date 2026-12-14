import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Importação de currículo (PDF/DOCX até 5 MB) passa por Server Action; o padrão é 1 MB.
    serverActions: { bodySizeLimit: "6mb" },
  },
  images: {
    // Avatares servidos pelo Clerk.
    remotePatterns: [{ protocol: "https", hostname: "img.clerk.com" }],
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@swisseph/node", "pdfkit"],
};

export default nextConfig;

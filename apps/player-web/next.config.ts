import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Try Live / desktop Chrome hits 127.0.0.1 while Next treats localhost as origin.
  allowedDevOrigins: ["127.0.0.1", "localhost", "0.0.0.0"],
  transpilePackages: [
    "@hilball/ui",
    "@hilball/game-renderer",
    "@hilball/shared-types",
    "@hilball/validation",
  ],
};

export default nextConfig;

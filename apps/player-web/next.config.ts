import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@hilball/ui",
    "@hilball/game-renderer",
    "@hilball/shared-types",
    "@hilball/validation",
  ],
};

export default nextConfig;

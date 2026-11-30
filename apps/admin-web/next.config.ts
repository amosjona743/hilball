import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@hilball/ui", "@hilball/shared-types"],
};

export default nextConfig;

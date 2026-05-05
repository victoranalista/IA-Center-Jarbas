import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  turbopack: {
    // Silencia o aviso de "multiple lockfiles detected".
    root: path.resolve("."),
  },
};

export default nextConfig;

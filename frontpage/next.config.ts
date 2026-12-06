import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const nextConfig: NextConfig = {
  output: "export",
  outputFileTracingRoot: path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."),
  distDir: "dist",
  basePath: "",
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
};

export default nextConfig;

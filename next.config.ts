import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  // Faster local dev recompiles (Next.js 16 default; explicit for clarity).
  experimental: {
    turbopackFileSystemCacheForDev: true,
  },
};

export default nextConfig;

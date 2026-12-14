import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep every URL exactly as the old site had it (all end in "/"), so Google rankings carry over.
  trailingSlash: true,
  images: { formats: ["image/avif", "image/webp"] },
};

export default nextConfig;

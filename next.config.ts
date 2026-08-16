import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Images are resized/compressed client-side before upload, but keep
      // headroom for browsers where that isn't supported (e.g. no Canvas).
      bodySizeLimit: "8mb",
    },
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Read from disk when he looks for a page, so they have to travel with that function.
  outputFileTracingIncludes: {
    "/api/page": ["library/passages.json", "library/vectors.bin"],
  },
};

export default nextConfig;

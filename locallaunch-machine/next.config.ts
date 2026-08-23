import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [],
  },
  // @napi-rs/canvas ships a native binary loaded via a non-ESM-bundleable
  // js-binding.js — keep it (and pdf-lib/archiver, which don't need
  // bundling either) as real require() calls at runtime instead of trying
  // to bundle them into the serverless function.
  serverExternalPackages: ["@napi-rs/canvas", "archiver"],
};

export default nextConfig;

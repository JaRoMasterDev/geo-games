import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // app/flag/[code] reads the flag pictures from the package at run time when
  // a cached flag is refreshed, so they have to ship with the function.
  outputFileTracingIncludes: {
    "/flag/*": ["./node_modules/flag-icons/flags/4x3/*.svg"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false, // the little next.js badge sat on top of my stop button
  agentRules: false, // next.js would otherwise write its own AGENTS.md into the folder the first time it runs
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // someone running this from the zip won't have my secret keys (they can't go in a zip), so every /api call
  // goes to my live site instead, which has them. the pages still run from this computer.
  // on vercel the keys are always there, and the VERCEL check makes sure the live site never asks itself
  async rewrites() {
    if (process.env.FIREBASE_SERVICE_ACCOUNT || process.env.VERCEL) return { beforeFiles: [] };
    return { beforeFiles: [{ source: "/api/:path*", destination: "https://ghost-bus-a4.vercel.app/api/:path*" }] };
  },
};

export default nextConfig;

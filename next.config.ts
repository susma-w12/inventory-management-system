import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // No experimental.staleTimes here: its dynamic default is 0, so every page
  // visit asks the server. A cached page can show data that another user has
  // already changed (for example a purchase order from a distributor).
  /* config options here */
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

import type { NextConfig } from "next";

/**
 * Next.js settings.
 *
 * We deliberately keep this small. "Cache Components" (a new Next.js 16
 * feature) is switched OFF so that every page simply shows fresh data on
 * every visit. That is easier to understand and is plenty fast for a club
 * website with a few hundred visitors.
 */
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      // Lets Tailwind CSS process our stylesheets.
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

import type { NextConfig } from "next";

/**
 * Next.js settings.
 *
 * We deliberately keep this small. "Cache Components" (a new Next.js 16
 * feature) is switched OFF so that every page simply shows fresh data on
 * every visit. That is easier to understand and is plenty fast for a club
 * website with a few hundred visitors.
 */

// Allow <Image> to show files stored in OUR Supabase project's public storage.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseUrl ? [new URL(`${supabaseUrl}/storage/v1/object/public/**`)] : [],
  },
  // Letters are drawn on the server and need the college banner image.
  // On Vercel, files in /public aren't bundled with server code unless we ask.
  outputFileTracingIncludes: {
    "/**": ["./public/gvp-banner.png"],
  },
  experimental: {
    serverActions: {
      // Forms may upload files (posters, certificates) up to ~2 MB.
      bodySizeLimit: "3mb",
    },
  },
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

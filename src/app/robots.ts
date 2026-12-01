import type { MetadataRoute } from "next";

/** Tells search engines which pages to leave out (private / personal pages). */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/login", "/check-status", "/letters", "/verify/"] },
  };
}

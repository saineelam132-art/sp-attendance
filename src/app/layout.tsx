import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { cookies } from "next/headers";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SITE } from "@/lib/site";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import "./globals.css";

/**
 * ROOT LAYOUT — wraps every page with the header and footer.
 */

// "Inter" font, downloaded at build time and served from our own site.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: `${SITE.chapterName} — GVPCE`,
    template: `%s · ${SITE.chapterName}, GVPCE`,
  },
  description: SITE.tagline,
};

export const viewport: Viewport = {
  themeColor: "#0b2545",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Is a staff member signed in? (Supabase keeps the login in a cookie ending in "-auth-token".)
  // Only used to change the header button to "Staff dashboard" — real checks happen on each staff page.
  const signedIn = (await cookies()).getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"));

  return (
    <html lang="en-IN" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        {/* Lets keyboard users jump straight past the menu */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        {!isSupabaseConfigured && (
          <p className="bg-flame-100 px-4 py-2 text-center text-sm text-flame-800">
            <strong>Demo mode:</strong> showing sample events. Connect the database (see README) to go live.
          </p>
        )}
        <SiteHeader signedIn={signedIn} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}

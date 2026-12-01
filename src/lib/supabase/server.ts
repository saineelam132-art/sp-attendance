import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config";

/**
 * Supabase client for SERVER code (pages, server actions).
 *
 * It acts as the person visiting: a public visitor gets public data only,
 * a logged-in staff member gets what their role allows. The database's
 * security rules (RLS) decide — not this code.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Pages can't set cookies — that's fine, proxy.ts refreshes the login cookie.
        }
      },
    },
  });
}

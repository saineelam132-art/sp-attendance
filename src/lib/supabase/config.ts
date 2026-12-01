/**
 * Reads the Supabase settings from environment variables (.env.local).
 * If they are missing, the site runs in DEMO MODE with sample data, so a
 * new student can still run and look at the website.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** true when the database is connected; false = demo mode. */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);

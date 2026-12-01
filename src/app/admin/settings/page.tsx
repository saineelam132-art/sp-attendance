import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { toBranch, toSettings } from "@/lib/db-mappers";
import { createClient } from "@/lib/supabase/server";
import { SettingsForm } from "./SettingsForm";

export const metadata: Metadata = { title: "Settings" };

/** ADMIN: chapter-wide settings. */
export default async function SettingsPage() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data: settingsRow }, { data: branchRows }] = await Promise.all([
    supabase.from("app_settings").select("*").eq("id", 1).maybeSingle(),
    supabase.from("branches").select("*").order("sort_order"),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy-900">Settings</h1>
      <SettingsForm settings={toSettings(settingsRow)} branches={(branchRows ?? []).map(toBranch)} />
    </div>
  );
}

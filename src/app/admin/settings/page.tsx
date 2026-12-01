import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { toBranch, toSettings } from "@/lib/db-mappers";
import { createClient } from "@/lib/supabase/server";
import { SettingsForm, SignatureForm } from "./SettingsForm";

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

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-navy-900">Signature images</h2>
        <p className="text-sm text-slate-600">
          PNG or JPG, up to 1 MB — a photo of the signature on white paper, cropped close, works well. They appear on letters when
          switched on in the letter templates. Team coordinators&apos; signatures are uploaded on each event&apos;s Letters page.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <SignatureForm who="president" label="Chapter President" hasSignature={Boolean(toSettings(settingsRow).presidentSignaturePath)} />
          <SignatureForm who="faculty" label="Chapter Faculty Advisor" hasSignature={Boolean(toSettings(settingsRow).facultySignaturePath)} />
        </div>
      </section>
    </div>
  );
}

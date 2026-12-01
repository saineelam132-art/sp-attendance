import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/types";
import { PasswordForm } from "./PasswordForm";

export const metadata: Metadata = { title: "My account" };

/** Every staff member: see their details and change their password. */
export default async function AccountPage() {
  const me = await requireStaff();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy-900">My account</h1>
      <dl className="grid max-w-md gap-2 rounded-2xl bg-ice-50 p-4 text-sm">
        <div><dt className="inline font-semibold">Name: </dt><dd className="inline">{me.fullName || "—"}</dd></div>
        <div><dt className="inline font-semibold">Email: </dt><dd className="inline">{me.email}</dd></div>
        <div><dt className="inline font-semibold">Role: </dt><dd className="inline">{ROLE_LABELS[me.role]}</dd></div>
        <div><dt className="inline font-semibold">Title: </dt><dd className="inline">{me.title || "—"}</dd></div>
      </dl>
      <h2 className="text-xl font-bold text-navy-900">Change password</h2>
      <PasswordForm />
    </div>
  );
}

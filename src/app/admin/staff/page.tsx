import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { toStaff } from "@/lib/db-mappers";
import { createClient } from "@/lib/supabase/server";
import { AddStaffForm, StaffRow } from "./StaffForms";

export const metadata: Metadata = { title: "Staff" };

/** ADMIN: manage who can sign in (admins, coordinators, faculty). */
export default async function StaffPage() {
  const me = await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").order("role").order("full_name");
  const staff = (data ?? []).map(toStaff);

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Staff</h1>
          <p className="text-slate-600">
            <strong>Admins</strong> manage everything. <strong>Coordinators</strong> verify submissions for events they’re
            assigned to (assign them on each event’s page). <strong>Faculty</strong> can view everything but not change it.
          </p>
        </div>
        <ul className="space-y-3">
          {staff.map((p) => (
            <StaffRow key={p.id} person={p} isMe={p.id === me.id} />
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-navy-900">Add a staff member</h2>
        <AddStaffForm />
      </section>
    </div>
  );
}

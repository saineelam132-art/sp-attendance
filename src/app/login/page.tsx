import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container } from "@/components/Container";
import { getCurrentStaff } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Staff login" };

/** STAFF LOGIN — for coordinators, admins and faculty. Volunteers don't need to log in. */
export default async function LoginPage(props: PageProps<"/login">) {
  const { next, error } = await props.searchParams;
  const staff = await getCurrentStaff();
  // Already logged in with access → go straight to the dashboard.
  if (staff?.role && staff.isActive) redirect("/admin");

  return (
    <Container className="py-12">
      <div className="mx-auto max-w-md rounded-2xl border border-navy-100 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-navy-900">Staff login</h1>
        <p className="mt-1 text-sm text-slate-600">
          For coordinators, admins and faculty. Volunteers don&apos;t need an account.
        </p>

        {!isSupabaseConfigured ? (
          <p className="mt-6 rounded-lg bg-flame-50 p-4 text-sm text-flame-800">
            <strong>Demo mode:</strong> the database is not connected yet, so login is switched off. Follow
            “Connect the database” in README.md to set it up.
          </p>
        ) : (
          <>
            {error === "no-access" && (
              <p role="alert" className="mt-6 rounded-lg bg-flame-50 p-4 text-sm text-flame-800">
                Your account doesn&apos;t have access yet. Ask an admin to give you a role.
              </p>
            )}
            <div className="mt-6">
              <LoginForm next={typeof next === "string" ? next : "/admin"} />
            </div>
            <p className="mt-6 text-xs text-slate-500">
              Forgot your password? Ask a chapter admin to set a new one for you from the Staff page.
            </p>
          </>
        )}
      </div>
    </Container>
  );
}

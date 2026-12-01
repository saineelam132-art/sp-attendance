import { Container } from "@/components/Container";
import { requireStaff } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/types";
import { signOut } from "../login/actions";
import { AdminNav } from "./AdminNav";

/**
 * STAFF AREA LAYOUT — wraps every page under /admin.
 * requireStaff() sends anyone who isn't logged-in staff to the login page.
 */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const staff = await requireStaff();

  return (
    <>
      <div className="bg-navy-900 text-white">
        <Container className="py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-navy-100">Signed in as</p>
              <p className="font-semibold">
                {staff.fullName || staff.email}{" "}
                <span className="ml-1 rounded-full bg-ice-500/30 px-2 py-0.5 text-xs font-medium text-ice-50">
                  {ROLE_LABELS[staff.role]}
                </span>
              </p>
            </div>
            <form action={signOut}>
              <button className="min-h-11 rounded-full border border-white/50 px-4 text-sm font-semibold hover:bg-white/10">
                Sign out
              </button>
            </form>
          </div>
          <div className="mt-4">
            <AdminNav role={staff.role} />
          </div>
        </Container>
      </div>
      <Container className="py-8">{children}</Container>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { toBranch, toClassSection } from "@/lib/db-mappers";
import { createClient } from "@/lib/supabase/server";
import { BranchesEditor } from "./BranchesEditor";
import { SectionsEditor } from "./SectionsEditor";

export const metadata: Metadata = { title: "Branches & advisors" };

/**
 * ADMIN: branches + HOD names, and Year/Section → Faculty Advisor.
 * Letters fill in these names automatically.
 */
export default async function BranchesPage(props: PageProps<"/admin/branches">) {
  await requireAdmin();
  const { branch: chosenCode, saved } = await props.searchParams;
  const supabase = await createClient();

  const { data: branchRows } = await supabase.from("branches").select("*").order("sort_order");
  const branches = (branchRows ?? []).map(toBranch);
  const chosen = branches.find((b) => b.code === chosenCode) ?? branches[0];

  const { data: sectionRows } = chosen
    ? await supabase.from("class_sections").select("*").eq("branch_id", chosen.id)
    : { data: [] };
  const sections = (sectionRows ?? []).map(toClassSection);

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Branches & HODs</h1>
          <p className="text-slate-600">The branch code is printed on letters, e.g. “MECH 1”. The HOD is CC’d on letters.</p>
        </div>
        {saved === "branches" && <Saved>Branches saved.</Saved>}
        {/* key: start fresh from the database after every save */}
        <BranchesEditor key={branches.map((b) => b.id).join()} branches={branches} />
      </section>

      {chosen && (
        <section className="space-y-4">
          <div>
            <h2 className="text-2xl font-bold text-navy-900">Sections & Faculty Advisors</h2>
            <p className="text-slate-600">
              Each Year + Section’s Faculty Advisor receives that section’s letters. Volunteers can only pick sections listed here.
            </p>
          </div>
          {/* Branch picker */}
          <nav aria-label="Choose branch" className="flex flex-wrap gap-2">
            {branches.map((b) => (
              <Link
                key={b.id}
                href={`/admin/branches?branch=${b.code}`}
                aria-current={b.id === chosen.id ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold ${
                  b.id === chosen.id ? "bg-navy-900 text-white" : "bg-navy-50 text-navy-900 hover:bg-navy-100"
                }`}
              >
                {b.code}
              </Link>
            ))}
          </nav>
          {saved === "sections" && <Saved>Sections for {chosen.code} saved.</Saved>}
          {/* key: start fresh when switching branch or after saving */}
          <SectionsEditor key={[chosen.id, ...sections.map((s) => s.id)].join()} branch={chosen} sections={sections} />
        </section>
      )}
    </div>
  );
}

function Saved({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
      {children}
    </p>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container } from "@/components/Container";
import { inputClass } from "@/components/ui/form";

export const metadata: Metadata = { title: "Verify a letter" };

/** Type a letter's reference number (if you can't scan the QR code). */
export default async function VerifyPage(props: PageProps<"/verify">) {
  const { ref } = await props.searchParams;
  if (typeof ref === "string" && ref.trim()) redirect(`/verify/${encodeURIComponent(ref.trim().toUpperCase())}`);

  return (
    <Container className="py-10">
      <div className="mx-auto max-w-xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-navy-900">Verify an On-Duty letter</h1>
          <p className="mt-2 text-slate-600">
            Scan the QR code on the letter, or type the reference number printed next to it (it starts with LTR).
          </p>
        </div>
        <form method="get" className="flex flex-col gap-3 rounded-2xl border border-navy-100 bg-white p-4 sm:flex-row sm:items-end sm:p-5">
          <label className="block flex-1">
            <span className="mb-1 block text-sm font-semibold text-navy-900">Letter reference number</span>
            <input name="ref" required placeholder="LTR26-…" autoCapitalize="characters" className={`${inputClass} uppercase`} />
          </label>
          <button className="min-h-11 rounded-full bg-flame-400 px-6 font-semibold text-navy-950 hover:bg-flame-300">Verify</button>
        </form>
      </div>
    </Container>
  );
}

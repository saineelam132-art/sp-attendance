import { NextResponse, type NextRequest } from "next/server";
import { loadLetterAssets } from "@/lib/letters/assets";
import { renderLetterDocx } from "@/lib/letters/docx";
import { findLetterByRef } from "@/lib/letters/issued";
import { renderLetterPdf } from "@/lib/letters/pdf";
import { findSubmissionForVolunteer } from "@/lib/submissions-db";
import { createClient } from "@/lib/supabase/server";

/**
 * DOWNLOAD A LETTER — /letters/<LTR-reference>/pdf  or  /docx
 *
 * Who may download:
 *   • staff who can see that event (checked by the database rules), or
 *   • the volunteer, for their own personal letter, when the link carries
 *     their roll number + submission reference (?roll=…&sref=…).
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/letters/[ref]/[format]">) {
  const { ref, format } = await ctx.params;
  if (format !== "pdf" && format !== "docx") return new NextResponse("Unknown format", { status: 404 });

  const letter = await findLetterByRef(ref);
  if (!letter) return new NextResponse("Letter not found", { status: 404 });

  // --- access check ---
  const supabase = await createClient();
  const { data: staffCanSee } = await supabase.from("letters").select("id").eq("id", letter.id).maybeSingle();
  let allowed = Boolean(staffCanSee);
  if (!allowed && letter.kind === "personal" && letter.submissionId) {
    const roll = req.nextUrl.searchParams.get("roll") ?? "";
    const sref = req.nextUrl.searchParams.get("sref") ?? "";
    const own = await findSubmissionForVolunteer(roll, sref);
    allowed = own?.id === letter.submissionId;
  }
  if (!allowed) return new NextResponse("You don't have access to this letter.", { status: 403 });

  // --- render the frozen copy ---
  const assets = await loadLetterAssets(letter.content);
  const safeTitle = letter.title.replace(/[^A-Za-z0-9 .-]+/g, " ").replace(/\s+/g, "-").replace(/^-|-$/g, "");
  const filename = `${letter.referenceNo}-${safeTitle}`.slice(0, 120);

  if (format === "pdf") {
    const pdf = await renderLetterPdf(letter.content, assets);
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${filename}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  }
  const docx = await renderLetterDocx(letter.content, assets);
  return new NextResponse(new Uint8Array(docx), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${filename}.docx"`,
      "Cache-Control": "private, no-store",
    },
  });
}

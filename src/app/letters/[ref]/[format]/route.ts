import { NextResponse, type NextRequest } from "next/server";
import { CONTENT_TYPES, renderLetterFile } from "@/lib/letters/files";
import { findLetterByRef } from "@/lib/letters/issued";
import { allowRequest, TOO_MANY } from "@/lib/rate-limit";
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
    if (!(await allowRequest("download", 200, 3600))) return new NextResponse(TOO_MANY, { status: 429 });
    const roll = req.nextUrl.searchParams.get("roll") ?? "";
    const sref = req.nextUrl.searchParams.get("sref") ?? "";
    const own = await findSubmissionForVolunteer(roll, sref);
    allowed = own?.id === letter.submissionId;
  }
  if (!allowed) return new NextResponse("You don't have access to this letter.", { status: 403 });

  const file = await renderLetterFile(letter, format);
  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      "Content-Type": CONTENT_TYPES[format],
      // PDFs open in the browser; Word files download.
      "Content-Disposition": `${format === "pdf" ? "inline" : "attachment"}; filename="${file.filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

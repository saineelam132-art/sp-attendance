import JSZip from "jszip";
import { NextResponse, type NextRequest } from "next/server";
import { requireStaff, staffCanSeeEvent } from "@/lib/auth";
import { getEventById } from "@/lib/events";
import { renderLetterFile, type LetterFormat } from "@/lib/letters/files";
import { getEventLetters } from "@/lib/letters/issued";

/** Making many PDFs can take a while — allow up to 60 seconds. */
export const maxDuration = 60;

const FOLDERS = { personal: "1-Personal letters", team: "2-Team letters", section: "3-Section-wise letters" } as const;

/**
 * ONE-CLICK ZIP of every current letter of an event.
 *   /admin/letters/<eventId>/zip?format=pdf   (default)
 *   …?format=docx   or   …?format=both
 * Only letters this staff member may see are included (database rules).
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/admin/letters/[eventId]/zip">) {
  const staff = await requireStaff();
  const { eventId } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(eventId)) return new NextResponse("Event not found", { status: 404 });
  if (!(await staffCanSeeEvent(staff, eventId))) return new NextResponse("You don't have access to this event.", { status: 403 });
  const want = req.nextUrl.searchParams.get("format") ?? "pdf";
  const formats: LetterFormat[] = want === "both" ? ["pdf", "docx"] : want === "docx" ? ["docx"] : ["pdf"];

  const [event, letters] = await Promise.all([getEventById(eventId), getEventLetters(eventId)]);
  if (!event) return new NextResponse("Event not found", { status: 404 });
  if (letters.length === 0) return new NextResponse("No letters have been issued for this event yet.", { status: 404 });

  const zip = new JSZip();
  // Make a few files at a time (quicker than one by one, gentler than all at once).
  const jobs = letters.flatMap((l) => formats.map((f) => ({ l, f })));
  for (let i = 0; i < jobs.length; i += 4) {
    const batch = await Promise.all(jobs.slice(i, i + 4).map(({ l, f }) => renderLetterFile(l, f).then((file) => ({ l, file }))));
    for (const { l, file } of batch) zip.file(`${FOLDERS[l.kind]}/${file.filename}`, file.data);
  }

  const data = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  const name = `${event.slug}-letters-${want}.zip`;
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

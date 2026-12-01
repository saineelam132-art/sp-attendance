import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * Opens a volunteer's certificate for staff.
 * Certificates are private, so we:
 *   1. check the staff member may see this submission (database rules), then
 *   2. make a link that works for 2 minutes only, and send them there.
 */
export async function GET(_req: Request, ctx: RouteContext<"/admin/certificate/[submissionId]">) {
  await requireStaff();
  const { submissionId } = await ctx.params;

  const supabase = await createClient();
  const { data } = await supabase.from("submissions").select("certificate_path").eq("id", submissionId).maybeSingle();
  if (!data?.certificate_path) return new NextResponse("Certificate not found", { status: 404 });

  const { data: signed, error } = await createAdminClient()
    .storage.from("certificates")
    .createSignedUrl(data.certificate_path, 120);
  if (error || !signed) return new NextResponse("Could not open the certificate", { status: 500 });
  return NextResponse.redirect(signed.signedUrl);
}

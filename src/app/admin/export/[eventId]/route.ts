import ExcelJS from "exceljs";
import { NextResponse, type NextRequest } from "next/server";
import { formatDays, semesterLabel, yearLabel } from "@/lib/attendance";
import { requireStaff, staffCanSeeEvent } from "@/lib/auth";
import { getEventById } from "@/lib/events";
import { formatDateTime, formatTime } from "@/lib/format";
import { datesSummary } from "@/lib/letters/build";
import { getEventLetters } from "@/lib/letters/issued";
import { getEventSubmissions } from "@/lib/submissions-db";

/**
 * EXPORT an event's submissions for staff.
 *   /admin/export/<eventId>?format=xlsx  → Excel with 3 sheets (Volunteers, Days, Summary)
 *   /admin/export/<eventId>?format=csv   → one row per volunteer (opens in Excel / Google Sheets)
 * Only rows this staff member may see are included (database rules).
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/admin/export/[eventId]">) {
  const staff = await requireStaff();
  const { eventId } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(eventId)) return new NextResponse("Event not found", { status: 404 });
  if (!(await staffCanSeeEvent(staff, eventId))) return new NextResponse("You don't have access to this event.", { status: 403 });
  const format = req.nextUrl.searchParams.get("format") === "csv" ? "csv" : "xlsx";

  const event = await getEventById(eventId);
  if (!event) return new NextResponse("Event not found", { status: 404 });
  const [subs, letters] = await Promise.all([getEventSubmissions(eventId), getEventLetters(eventId)]);
  const letterBySub = new Map(letters.filter((l) => l.kind === "personal").map((l) => [l.submissionId, l]));

  const STATUS: Record<string, string> = {
    pending: "Pending",
    verified: "Verified",
    approved: "Approved",
    letter_issued: "Letter issued",
    rejected: "Rejected",
  };

  // One row per volunteer.
  const header = [
    "Reference no.", "Status", "Name", "Roll no.", "Branch", "Year", "Semester", "Section", "Team",
    "Email", "Phone", "Dates", "Total days", "Verified by", "Rejection reason", "Letter no.", "Letter emailed",
    "Submitted", "Last updated",
  ];
  const rows = subs.map((s) => {
    const l = letterBySub.get(s.id);
    return [
      s.referenceNo, STATUS[s.status] ?? s.status, s.fullName, s.rollNo, s.branchCode, yearLabel(s.year), semesterLabel(s.semester),
      `${s.branchCode} ${s.section}`, s.teamName, s.email, s.phone, datesSummary(s.days), Number(formatDays(s.totalDays)),
      s.verifiedByName ?? "", s.rejectionReason ?? "", l?.referenceNo ?? "", l?.emailedAt ? formatDateTime(l.emailedAt) : "",
      formatDateTime(s.createdAt), formatDateTime(s.updatedAt),
    ];
  });
  const base = `${event.slug}-volunteers`;

  if (format === "csv") {
    const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
    // "﻿" makes Excel open the file as UTF-8 (so names with special letters show correctly).
    return new NextResponse(`﻿${csv}`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${base}.csv"`,
        "Cache-Control": "private, no-store",
      },
    });
  }

  // ---- Excel ----
  const wb = new ExcelJS.Workbook();
  wb.creator = "ISHRAE Student Chapter, GVPCE";

  const v = wb.addWorksheet("Volunteers", { views: [{ state: "frozen", ySplit: 1 }] });
  v.addRow(header);
  rows.forEach((r) => v.addRow(r.map(safeText)));
  styleHeader(v);
  v.autoFilter = { from: "A1", to: { row: 1, column: header.length } };

  const d = wb.addWorksheet("Days", { views: [{ state: "frozen", ySplit: 1 }] });
  d.addRow(["Reference no.", "Name", "Roll no.", "Team", "Date", "Session", "Start", "End", "Counts as (days)", "Changed by hand", "Status"]);
  for (const s of subs) {
    for (const day of s.days) {
      d.addRow([s.referenceNo, s.fullName, s.rollNo, s.teamName, day.date, day.sessionLabel, formatTime(day.startTime), formatTime(day.endTime), day.dayValue, day.overridden ? "Yes" : "", STATUS[s.status]].map(safeText));
    }
  }
  styleHeader(d);

  const sum = wb.addWorksheet("Summary");
  sum.addRow([event.name]);
  sum.getRow(1).font = { bold: true, size: 14 };
  sum.addRow([]);
  sum.addRow(["Team", "Pending", "Verified", "Approved / letter issued", "Rejected", "Total"]);
  for (const t of event.teams) {
    const mine = subs.filter((s) => s.teamId === t.id);
    const n = (st: string[]) => mine.filter((s) => st.includes(s.status)).length;
    sum.addRow([t.name, n(["pending"]), n(["verified"]), n(["approved", "letter_issued"]), n(["rejected"]), mine.length]);
  }
  sum.getRow(3).font = { bold: true };
  sum.columns.forEach((c, i) => (c.width = i === 0 ? 38 : 14));

  const buffer = await wb.xlsx.writeBuffer();
  return new NextResponse(new Uint8Array(buffer as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${base}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}

/**
 * Stops "formula injection": a cell starting with = + - @ could run as a
 * formula when opened in Excel. We put an apostrophe in front so it stays text.
 */
function safeText(value: string | number): string | number {
  return typeof value === "string" && /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

function csvCell(value: string | number): string {
  const v = String(safeText(value));
  return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

function styleHeader(ws: ExcelJS.Worksheet) {
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: "FFFFFFFF" } };
  head.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B2545" } };
  ws.columns.forEach((col) => {
    let max = 10;
    col.eachCell?.({ includeEmpty: false }, (cell) => {
      max = Math.max(max, Math.min(50, String(cell.value ?? "").length + 2));
    });
    col.width = max;
  });
}

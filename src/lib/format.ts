/**
 * DATE FORMATTING HELPERS
 *
 * Dates are stored as "YYYY-MM-DD". We format them in Indian English,
 * e.g. "31 Oct 2026". Times are shown in India time (IST).
 */

const IST = "Asia/Kolkata";

/** "2026-10-31" → a Date at midday UTC (avoids time-zone shifting the day). */
function parseDay(day: string): Date {
  return new Date(`${day}T12:00:00Z`);
}

/** "2026-10-31" → "31 Oct 2026" */
export function formatDay(day: string): string {
  return parseDay(day).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * A date range, kept short:
 *   same day        → "31 Oct 2026"
 *   same month      → "30 Nov – 2 Dec 2026" / "9 – 10 Jan 2027"
 */
export function formatDateRange(start: string, end: string): string {
  if (start === end) return formatDay(start);
  const s = parseDay(start);
  const e = parseDay(end);
  const sameYear = s.getUTCFullYear() === e.getUTCFullYear();
  const sameMonth = sameYear && s.getUTCMonth() === e.getUTCMonth();
  const startText = s.toLocaleDateString("en-IN", {
    day: "numeric",
    month: sameMonth ? undefined : "short",
    year: sameYear ? undefined : "numeric",
    timeZone: "UTC",
  });
  return `${startText} – ${formatDay(end)}`;
}

/** ISO date-time → "5 Dec 2026, 11:59 pm" in India time. */
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: IST,
  });
}

/** "09:00" → "9:00 AM", "15:30" → "3:30 PM" */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** Day of month and short month, for the date "chip" on event cards. */
export function dayAndMonth(day: string): { day: string; month: string } {
  const d = parseDay(day);
  return {
    day: String(d.getUTCDate()),
    month: d.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" }),
  };
}

/* ---------- For date-time boxes in admin forms (always India time) ---------- */

/** ISO date-time → "2026-10-31T09:00" for an <input type="datetime-local">, in IST. */
export function toIstInputValue(iso: string): string {
  // Shift by +5:30 and read the UTC parts — gives the India wall-clock time.
  const ist = new Date(new Date(iso).getTime() + 330 * 60 * 1000);
  return ist.toISOString().slice(0, 16);
}

/** "2026-10-31T09:00" typed in a form (India time) → ISO with +05:30. */
export function fromIstInputValue(local: string): string {
  return `${local}:00+05:30`;
}

/** Today's date in India, "YYYY-MM-DD" (used as the date printed on letters). */
export function todayInIndia(): string {
  return new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
}

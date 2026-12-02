// All "days" in the app are Asia/Kolkata calendar dates as YYYY-MM-DD strings.
// IST has no daylight saving, so a fixed +5:30 offset is exact.
const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function istDateOf(ts: Date | string): string {
  const d = typeof ts === "string" ? new Date(ts) : ts;
  return new Date(d.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

export function todayIST(now: Date = new Date()): string {
  return istDateOf(now);
}

function dayToUTC(day: string): number {
  return Date.parse(`${day}T00:00:00Z`);
}

export function addDays(day: string, n: number): string {
  return new Date(dayToUTC(day) + n * DAY_MS).toISOString().slice(0, 10);
}

/** Whole days from a to b (positive when b is later). */
export function daysBetween(a: string, b: string): number {
  return Math.round((dayToUTC(b) - dayToUTC(a)) / DAY_MS);
}

/** Time of day in IST, e.g. "9:42 am". */
export function istTime(ts: Date | string): string {
  const d = new Date((typeof ts === "string" ? new Date(ts) : ts).getTime() + IST_OFFSET_MS);
  let h = d.getUTCHours();
  const m = d.getUTCMinutes();
  const ap = h >= 12 ? "pm" : "am";
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, "0")} ${ap}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2 Dec" or "2 Dec 2027" when the year differs from the reference day. */
export function shortDay(day: string, ref?: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const base = `${d} ${MONTHS[m - 1]}`;
  if (ref && ref.slice(0, 4) !== day.slice(0, 4)) return `${base} ${y}`;
  return base;
}

/** Local-date helpers. Days are stored as YYYY-MM-DD in the user's own time zone. */
export function dayStr(d: Date = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}
export function parseDay(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
export function addDays(s: string, n: number) {
  const d = parseDay(s);
  d.setDate(d.getDate() + n);
  return dayStr(d);
}
/** Monday of the week containing `s`. */
export function weekStart(s: string) {
  const d = parseDay(s);
  const dow = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dow);
  return dayStr(d);
}
export function daysBetween(a: string, b: string) {
  return Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86400000);
}
export function fmtDay(s: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) {
  return parseDay(s).toLocaleDateString("en-IN", opts);
}
export function fmtTime(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const ampm = h >= 12 ? "pm" : "am";
  const hh = h % 12 || 12;
  return `${hh}:${String(m).padStart(2, "0")} ${ampm}`;
}
export function hhmm(t: string | null | undefined) {
  return (t ?? "").slice(0, 5);
}

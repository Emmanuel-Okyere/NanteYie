export const cedis = (pesewas: number) =>
  `${pesewas < 0 ? "-" : ""}GH₵${(Math.abs(pesewas) / 100).toLocaleString("en-GH", { minimumFractionDigits: pesewas % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

/** "1,250.50" -> 125050, or null when it isn't an amount */
export function toPesewas(raw: unknown): number | null {
  const v = String(raw ?? "").replace(/[,\s]/g, "");
  return /^-?\d{1,8}(\.\d{1,2})?$/.test(v) ? Math.round(Number(v) * 100) : null;
}

const at = (date: string) => new Date(`${date}T00:00:00Z`);
export const niceDate = (date: string) =>
  at(date).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
/** Ghana keeps UTC all year */
export const today = () => new Date().toISOString().slice(0, 10);
export const addDays = (date: string, n: number) => new Date(at(date).getTime() + n * 86400_000).toISOString().slice(0, 10);
export const isDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(at(d).getTime()) && at(d).toISOString().slice(0, 10) === d;
/** The first and last days a family can choose */
export const bookingWindow = (s: { minNoticeDays: number; maxAheadDays: number }) => ({ first: addDays(today(), s.minNoticeDays), last: addDays(today(), s.maxAheadDays) });
export const dayList = (date: string, days: number) => Array.from({ length: days }, (_, i) => addDays(date, i));
export const stamp = (d: Date) => d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });

export const STATUS: Record<string, { label: string; tone: string }> = {
  PENDING_PAYMENT: { label: "Awaiting deposit", tone: "bg-amber-100 text-amber-900" },
  REQUESTED: { label: "Awaiting confirmation", tone: "bg-sky-100 text-sky-900" },
  CONFIRMED: { label: "Confirmed", tone: "bg-emerald-100 text-emerald-900" },
  COMPLETED: { label: "Completed", tone: "bg-mist text-ink" },
  CANCELLED: { label: "Cancelled", tone: "bg-rose-100 text-rose-900" },
  EXPIRED: { label: "Expired, not paid", tone: "bg-mist text-soft" },
};
export const METHODS: Record<string, string> = { PAYSTACK: "Paystack", CASH: "Cash", MOMO: "Mobile money", BANK: "Bank transfer" };

/** An unpaid booking past its hold is over, even before the next clean-up writes it down */
export const liveStatus = (b: { status: string; holdUntil: Date | null }) =>
  ["PENDING_PAYMENT", "REQUESTED"].includes(b.status) && b.holdUntil && b.holdUntil < new Date() ? "EXPIRED" : b.status;

/** The free start dates closest to the one a family wanted, soonest first */
export function nearestFree(taken: string[], date: string, days: number, first: string, last: string, count = 3) {
  const busy = new Set(taken), found: string[] = [];
  const ok = (d: string) => d >= first && d <= last && !dayList(d, days).some((x) => busy.has(x));
  for (let n = 1; n <= 366 && found.length < count; n++) for (const d of [addDays(date, -n), addDays(date, n)]) if (found.length < count && ok(d)) found.push(d);
  return found.sort();
}

/** The one place prices are worked out: the booking form shows it live and the server repeats it before saving */
export type Rates = { name: string; dayRate: number; includedKm: number; perKm: number };
export type Line = { label: string; qty: number; unitPrice: number; amount: number };

export function quote(input: {
  hearse?: Rates | null;
  days: number;
  km: number;
  services: { name: string; price: number; qty: number }[];
  depositPct: number;
}) {
  const lines: Line[] = [];
  const add = (label: string, qty: number, unitPrice: number) => lines.push({ label, qty, unitPrice, amount: qty * unitPrice });
  if (input.hearse) {
    const h = input.hearse;
    add(`${h.name}, ${input.days} ${input.days === 1 ? "day" : "days"}`, input.days, h.dayRate);
    const extra = Math.max(0, input.km - h.includedKm * input.days);
    if (extra && h.perKm) add(`Extra distance, ${extra} km`, extra, h.perKm);
  }
  for (const s of input.services) if (s.qty > 0) add(s.name, s.qty, s.price);
  const total = lines.reduce((n, l) => n + l.amount, 0);
  return { lines, total, deposit: depositFor(total, input.depositPct) };
}

/** Rounded up to a whole cedi, never more than the total */
export const depositFor = (total: number, pct: number) => Math.max(0, Math.min(total, Math.ceil((total * pct) / 10_000) * 100));

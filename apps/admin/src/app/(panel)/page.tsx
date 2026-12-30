import { BookingRows } from "@/components/BookingRows";
import { requireStaff } from "@hearse/core/lib/auth";
import { db } from "@hearse/core/lib/db";
import { addDays, cedis, today } from "@hearse/core/lib/format";
import { WAITING } from "./queries";

export default async function Today() {
  await requireStaff();
  const t = today(), include = { hearse: true, payments: true } as const;
  const [waiting, next, month] = await Promise.all([
    db.booking.findMany({ where: WAITING(), include, orderBy: { date: "asc" }, take: 20 }),
    // from a week back, so a journey of several days still under way shows
    db.booking.findMany({ where: { status: "CONFIRMED", date: { gte: addDays(t, -6), lte: addDays(t, 14) } }, include, orderBy: [{ date: "asc" }, { time: "asc" }] }),
    db.payment.aggregate({ where: { status: "SUCCESS", paidAt: { gte: new Date(`${t.slice(0, 8)}01T00:00:00Z`) } }, _sum: { amount: true } }),
  ]);
  const coming = next.filter((b) => addDays(b.date, b.days - 1) >= t);
  return (
    <div className="max-w-5xl space-y-10">
      <div className="flex flex-wrap items-baseline justify-between gap-3"><h1 className="font-display text-3xl">Today</h1><p className="text-soft">Received this month: <b className="text-ink">{cedis(month._sum.amount ?? 0)}</b></p></div>
      <section><h2 className="mb-3 text-lg font-semibold">Needs you</h2><BookingRows list={waiting} empty="Nothing is waiting." /></section>
      <section><h2 className="mb-3 text-lg font-semibold">Next two weeks</h2><BookingRows list={coming} empty="No confirmed bookings in the next two weeks." /></section>
    </div>
  );
}

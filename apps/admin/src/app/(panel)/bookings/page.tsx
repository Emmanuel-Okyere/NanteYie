import Link from "next/link";
import { BookingRows } from "@/components/BookingRows";
import { requireStaff } from "@hearse/core/lib/auth";
import { db } from "@hearse/core/lib/db";
import { STATUS } from "@hearse/core/lib/format";

const SIZE = 30;
export default async function Bookings({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff();
  const q = await searchParams, page = Math.max(1, Math.floor(Number(q.page)) || 1), find = q.q?.trim();
  const like = { contains: find ?? "", mode: "insensitive" as const };
  const where = {
    ...(q.status && q.status in STATUS ? { status: q.status } : {}),
    ...(find ? { OR: [{ ref: like }, { contactName: like }, { deceasedName: like }, { phone: { contains: find.replace(/\s/g, "").replace(/^0/, "") } }] } : {}),
  };
  const [list, count] = await Promise.all([
    db.booking.findMany({ where, include: { hearse: true, payments: true }, orderBy: [{ date: "desc" }, { createdAt: "desc" }], skip: (page - 1) * SIZE, take: SIZE }),
    db.booking.count({ where }),
  ]);
  const to = (p: number) => `?${new URLSearchParams({ ...(q.status ? { status: q.status } : {}), ...(find ? { q: find } : {}), page: String(p) })}`;
  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="font-display text-3xl">Bookings</h1><Link href="/bookings/new" className="btn-primary">Book for a family</Link></div>
      <form className="flex flex-wrap gap-3">
        <input name="q" defaultValue={find} placeholder="Reference, name or phone" aria-label="Search" className="input max-w-xs" />
        <select name="status" defaultValue={q.status ?? ""} aria-label="Status" className="input w-auto"><option value="">Every status</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
        <button className="btn-line">Search</button>
      </form>
      <BookingRows list={list} empty="No bookings match." />
      {count > SIZE && <div className="flex items-center gap-4 text-sm">{page > 1 && <Link className="link" href={to(page - 1)}>Newer</Link>}<span>Page {page} of {Math.ceil(count / SIZE)}</span>{page * SIZE < count && <Link className="link" href={to(page + 1)}>Older</Link>}</div>}
    </div>
  );
}

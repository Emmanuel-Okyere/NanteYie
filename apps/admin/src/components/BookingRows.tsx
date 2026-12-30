import Link from "next/link";
import type { Booking, Hearse, Payment } from "@prisma/client";
import { cedis, liveStatus, niceDate } from "@hearse/core/lib/format";
import { shortName } from "@hearse/core/lib/places";
import { Status } from "@hearse/core/components/ui";

export function BookingRows({ list, empty }: { list: (Booking & { hearse: Hearse | null; payments: Payment[] })[]; empty: string }) {
  if (!list.length) return <p className="panel p-6 text-soft">{empty}</p>;
  return (
    <ul className="panel divide-y divide-line overflow-hidden">{list.map((b) => {
      const paid = b.payments.reduce((n, p) => n + (p.status === "SUCCESS" ? p.amount : 0), 0);
      return (
        <li key={b.id}><Link href={`/bookings/${b.id}`} className="grid gap-x-6 gap-y-1.5 px-5 py-4 text-[15px] hover:bg-mist md:grid-cols-[11rem_1fr_9rem_10rem] md:items-center">
          <span><b>{niceDate(b.date)}</b><span className="block text-sm text-soft">{b.time}{b.days > 1 && `, ${b.days} days`}</span></span>
          <span className="min-w-0"><b>{b.hearse?.name ?? "Services only"}</b><span className="block truncate text-sm text-soft">{b.contactName}. {shortName(b.pickupTown)} to {shortName(b.destTown)}</span>{b.attention && <span className="block text-sm font-semibold text-ox">{b.attention}</span>}</span>
          <span className="tabular-nums">{cedis(b.total)}<span className="block text-sm text-soft">{cedis(paid)} paid</span></span>
          <span className="md:text-right"><Status value={liveStatus(b)} /></span>
        </Link></li>
      );
    })}</ul>
  );
}

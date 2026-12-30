import Link from "next/link";
import type { Hearse, HearseImage } from "@prisma/client";
import { cedis } from "@hearse/core/lib/format";
import { HearsePicture } from "@hearse/core/components/HearseArt";

export function HearseCard({ h, trip }: { h: Hearse & { images: HearseImage[] }; trip?: { free: boolean; query: string } }) {
  return (
    <article className="rise group panel flex flex-col overflow-hidden">
      <Link href={`/hearses/${h.slug}`} tabIndex={-1} aria-hidden><HearsePicture hearse={h} /></Link>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-2xl leading-snug"><Link href={`/hearses/${h.slug}`} className="hover:text-ox">{h.name}</Link></h3>
        <p className="mt-1 text-sm text-soft">Seats {h.mourners} mourners. {h.includedKm} km a day included.</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <p><span className="text-xl font-semibold">{cedis(h.dayRate)}</span><span className="block text-sm text-soft">a day</span></p>
          {trip && !trip.free
            ? <span className="py-2.5 text-sm font-semibold text-soft">Taken on this date</span>
            : <Link href={`/book?hearse=${h.slug}${trip ? `&${trip.query}` : ""}`} className="btn-primary" aria-label={`Book ${h.name}`}>Book</Link>}
        </div>
      </div>
    </article>
  );
}

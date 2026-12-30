import Link from "next/link";
import { Check } from "lucide-react";
import type { Hearse, HearseImage } from "@prisma/client";
import { takenDays } from "@hearse/core/lib/bookings";
import { bookingWindow, cedis } from "@hearse/core/lib/format";
import { getSettings } from "@hearse/core/lib/settings";
import { HearsePicture } from "@hearse/core/components/HearseArt";
import { HearseDates } from "./HearseDates";
import { Seam } from "@hearse/core/components/ui";

/** Everything about one hearse. With only one in service this is the "Our hearse" page. */
export async function HearseDetails({ h, only }: { h: Hearse & { images: HearseImage[] }; only: boolean }) {
  const [all, s] = await Promise.all([takenDays([h.id]), getSettings()]), taken = all[h.id] ?? [], { first, last } = bookingWindow(s);
  return (
    <div className="wrap py-10">
      {!only && <Link href="/hearses" className="link mb-5 inline-block text-sm">All hearses</Link>}
      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <HearsePicture hearse={h} className="rounded-lg" />
          {h.images.length > 1 && (
            <div className="mt-3 grid grid-cols-3 gap-3">{h.images.slice(1).map((i) => (
              <a key={i.id} href={`/api/files/${i.key}`} target="_blank"><img src={`/api/files/${i.key}`} alt={`${h.name}, another view`} loading="lazy" className="aspect-[4/3] w-full rounded-md object-cover" /></a>
            ))}</div>
          )}
          <h1 className="mt-10 font-display text-5xl leading-none sm:text-6xl">{only ? "Our hearse" : h.name}</h1>
          <p className="mt-5 max-w-prose text-xl text-soft">{h.description}</p>
          <ul className="mt-7 grid gap-3 sm:grid-cols-2">{[`Seats ${h.mourners} mourners`, ...h.features].map((f) => <li key={f} className="flex gap-2.5"><Check size={19} className="mt-0.5 shrink-0 text-ox" aria-hidden />{f}</li>)}</ul>
        </div>
        <aside>
          <div className="overflow-hidden rounded-lg border border-line shadow-[0_24px_60px_-30px_rgba(23,18,26,.55)] lg:sticky lg:top-24"><Seam still /><div className="p-6">
            <p><span className="font-display text-5xl text-ox">{cedis(h.dayRate)}</span> <span className="text-soft">a day</span></p>
            <p className="mb-5 mt-2 text-soft">{h.includedKm} km a day included, then {cedis(h.perKm)} for each extra km.</p>
            <HearseDates slug={h.slug} taken={taken} today={first} last={last} />
          </div></div>
        </aside>
      </div>
    </div>
  );
}

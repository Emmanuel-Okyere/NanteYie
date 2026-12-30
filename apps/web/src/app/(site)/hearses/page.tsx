import { db } from "@hearse/core/lib/db";
import { getSettings } from "@hearse/core/lib/settings";
import { takenDays } from "@hearse/core/lib/bookings";
import { bookingWindow, dayList, isDate, niceDate } from "@hearse/core/lib/format";
import { HearseCard } from "@/components/HearseCard";
import { HearseDetails } from "@/components/HearseDetails";
import { SearchBar } from "@/components/SearchBar";
import { PageHead } from "@hearse/core/components/ui";

export async function generateMetadata() { return { title: (await db.hearse.count({ where: { published: true } })) === 1 ? "Our hearse" : "Hearses" }; }

export default async function Hearses({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const [s, all] = await Promise.all([
    getSettings(),
    db.hearse.findMany({ where: { published: true }, include: { images: { orderBy: { sort: "asc" } } }, orderBy: { dayRate: "asc" } }),
  ]);
  if (all.length === 1) return <HearseDetails h={all[0]!} only />;
  const window = bookingWindow(s), days = Math.min(s.maxDays, Math.max(1, Math.floor(Number(q.days)) || 1));
  const date = q.date && isDate(q.date) && q.date >= window.first && q.date <= window.last ? q.date : null;
  const taken = date ? await takenDays() : {}, query = date ? new URLSearchParams({ date, days: String(days) }).toString() : "";
  const cards = all.map((h) => ({ h, trip: date ? { free: !dayList(date, days).some((d) => taken[h.id]?.includes(d)), query } : undefined }))
    .sort((a, b) => Number(b.trip?.free ?? 1) - Number(a.trip?.free ?? 1));
  const free = cards.filter((c) => c.trip?.free).length;
  return (
    <>
      <PageHead title="The hearses" tone="birisi" stamp="chief">Choose a date to see which hearses are free. You see the price for the whole journey when you book.</PageHead>
      <div className="wrap py-10">
        <SearchBar v={date ? { date, days: String(days) } : undefined} {...window} maxDays={s.maxDays} />
        {date && <p className="mt-8 text-lg"><b>{free} of {cards.length} free</b> on {niceDate(date)}{days > 1 ? ` for ${days} days` : ""}.</p>}
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{cards.map((c) => <HearseCard key={c.h.id} {...c} />)}</div>
        {!all.length && <p className="text-soft">Our hearses will be listed here soon. Please contact us to book.</p>}
      </div>
    </>
  );
}

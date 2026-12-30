import Link from "next/link";
import { db } from "@hearse/core/lib/db";
import { cedis } from "@hearse/core/lib/format";
import { PageHead } from "@hearse/core/components/ui";

export const metadata = { title: "Services" };
export default async function Services() {
  const list = await db.service.findMany({ where: { published: true }, orderBy: [{ category: "asc" }, { name: "asc" }] });
  const groups = [...new Set(list.map((s) => s.category))];
  return (
    <>
      <PageHead title="For the day" tone="kuntun" stamp="heart">Add these to a hearse booking, or book them on their own.</PageHead>
      <div className="wrap space-y-14 py-14">
        {groups.map((g) => (
          <section key={g}>
            <h2 className="font-display text-4xl">{g}</h2>
            <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.filter((s) => s.category === g).map((s) => (
              <article key={s.id} className="rise group panel flex flex-col overflow-hidden">
                {s.imageKey && <img src={`/api/files/${s.imageKey}`} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover" />}
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-display text-xl">{s.name}</h3><p className="mt-1.5 text-soft">{s.description}</p>
                  <div className="mt-auto flex items-end justify-between gap-3 pt-5"><p><span className="text-xl font-semibold">{cedis(s.price)}</span><span className="block text-sm text-soft">per {s.unit}</span></p><Link href={`/book?service=${s.slug}`} className="btn-primary" aria-label={`Book ${s.name}`}>Book</Link></div>
                </div>
              </article>
            ))}</div>
          </section>
        ))}
        {!list.length && <p className="text-lg">We are only taking hearse bookings at the moment. <Link href="/book" className="link">Book a hearse</Link></p>}
      </div>
    </>
  );
}

import Link from "next/link";
import { HearsePicture } from "@hearse/core/components/HearseArt";
import { requireStaff } from "@hearse/core/lib/auth";
import { db } from "@hearse/core/lib/db";
import { cedis } from "@hearse/core/lib/format";

export default async function Hearses() {
  await requireStaff();
  const list = await db.hearse.findMany({ include: { images: { orderBy: { sort: "asc" } } }, orderBy: { name: "asc" } });
  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="font-display text-3xl">Hearses</h1><Link href="/hearses/new" className="btn-primary">Add hearse</Link></div>
      <p className="mt-2 text-soft">Add each vehicle separately, even two of the same kind. That is how double booking is prevented.</p>
      <ul className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{list.map((h) => (
        <li key={h.id}><Link href={`/hearses/${h.id}`} className="panel block overflow-hidden hover:border-ink"><HearsePicture hearse={h} /><span className="block p-4"><b>{h.name}</b><span className="block text-sm text-soft">{cedis(h.dayRate)} a day. {h.published ? "On the site" : "Hidden"}</span></span></Link></li>
      ))}</ul>
    </div>
  );
}

import Link from "next/link";
import { requireStaff } from "@hearse/core/lib/auth";
import { db } from "@hearse/core/lib/db";
import { cedis } from "@hearse/core/lib/format";

export default async function Services() {
  await requireStaff();
  const list = await db.service.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }] });
  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="font-display text-3xl">Services</h1><Link href="/services/new" className="btn-primary">Add service</Link></div>
      <p className="mt-2 text-soft">Families can add these to a hearse booking or book them alone. Hidden ones stay off the site.</p>
      <ul className="panel mt-6 divide-y divide-line overflow-hidden">{list.map((s) => <li key={s.id}><Link href={`/services/${s.id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-mist"><span><b>{s.name}</b><span className="block text-sm text-soft">{s.category}. {cedis(s.price)} per {s.unit}</span></span><span className={`text-sm font-semibold ${s.published ? "text-emerald-800" : "text-soft"}`}>{s.published ? "On the site" : "Hidden"}</span></Link></li>)}{!list.length && <li className="p-5 text-soft">No services yet.</li>}</ul>
    </div>
  );
}

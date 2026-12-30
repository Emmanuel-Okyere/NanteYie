import { notFound } from "next/navigation";
import { cache } from "react";
import { db } from "@hearse/core/lib/db";
import { HearseDetails } from "@/components/HearseDetails";

type P = { params: Promise<{ slug: string }> };
const load = cache((slug: string) => db.hearse.findFirst({ where: { slug, published: true }, include: { images: { orderBy: { sort: "asc" } } } }));
export async function generateMetadata({ params }: P) { return { title: (await load((await params).slug))?.name ?? "Hearse" }; }

export default async function HearsePage({ params }: P) {
  const [h, count] = await Promise.all([params.then((p) => load(p.slug)), db.hearse.count({ where: { published: true } })]);
  if (!h) notFound();
  return <HearseDetails h={h} only={count === 1} />;
}

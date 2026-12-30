import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@hearse/core/components/ActionForm";
import { FilePicker } from "@hearse/core/components/FilePicker";
import { Field } from "@hearse/core/components/ui";
import { requireStaff } from "@hearse/core/lib/auth";
import { db } from "@hearse/core/lib/db";
import { niceDate, today } from "@hearse/core/lib/format";
import { blockDays, removePhoto, saveHearse, unblock } from "../../actions";

export default async function HearseEdit({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params, isNew = id === "new";
  const h = isNew ? null : await db.hearse.findUnique({ where: { id }, include: { images: { orderBy: { sort: "asc" } }, days: { where: { date: { gte: today() } }, include: { booking: true }, orderBy: { date: "asc" } } } });
  if (!isNew && !h) notFound();
  const n = (v?: number) => (v === undefined ? "" : String(v / 100));
  return (
    <div className="max-w-5xl">
      <Link href="/hearses" className="link text-sm">Hearses</Link>
      <h1 className="mt-3 font-display text-3xl">{h?.name ?? "Add hearse"}</h1>
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1.5fr_1fr]">
        <ActionForm action={saveHearse.bind(null, h?.id ?? null)} submit="Save hearse" className="panel space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name"><input name="name" className="input" required defaultValue={h?.name} /></Field>
            <Field label="Kind"><select name="type" className="input" defaultValue={h?.type}>{["Saloon", "SUV", "Van", "Limousine", "Coach"].map((t) => <option key={t}>{t}</option>)}</select></Field>
            <Field label="Price a day (GH₵)"><input name="dayRate" inputMode="decimal" className="input" required defaultValue={n(h?.dayRate)} /></Field>
            <Field label="Kilometres included a day"><input name="includedKm" type="number" min={0} className="input" required defaultValue={h?.includedKm ?? 60} /></Field>
            <Field label="Price per extra km (GH₵)"><input name="perKm" inputMode="decimal" className="input" required defaultValue={n(h?.perKm)} /></Field>
            <Field label="Seats for mourners"><input name="mourners" type="number" min={0} className="input" required defaultValue={h?.mourners ?? 2} /></Field>
          </div>
          <Field label="Description"><textarea name="description" rows={3} className="input" required defaultValue={h?.description} /></Field>
          <Field label="Features" hint="One on each line."><textarea name="features" rows={5} className="input" defaultValue={h?.features.join("\n")} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><span className="label">Add photos</span><FilePicker name="photos" multiple /></div>
            <Field label="Colour" hint="For the drawing shown until there is a photo."><input name="color" type="color" className="h-11 w-20 rounded-md border border-line" defaultValue={h?.color ?? "#1d1c21"} /></Field>
          </div>
          <label className="flex items-center gap-2.5 font-semibold"><input type="checkbox" name="published" defaultChecked={h?.published} className="size-4.5 accent-ox" />Show on the site</label>
        </ActionForm>
        {h && <div className="space-y-6">
          {h.images.length > 0 && <section className="panel p-5"><h2 className="mb-4 text-lg font-semibold">Photos</h2><ul className="grid grid-cols-2 gap-3">{h.images.map((i) => <li key={i.id}><img src={`/api/files/${i.key}`} alt="" className="aspect-[16/10] w-full rounded-md object-cover" /><ActionForm action={removePhoto.bind(null, i.id)} submit="Remove" submitClass="btn-small" className="mt-2" confirm="Remove this photo?" /></li>)}</ul></section>}
          <section className="panel p-5"><h2 className="mb-4 text-lg font-semibold">Days taken</h2>
            <ul className="mb-5 divide-y divide-line border-y border-line text-[15px]">{h.days.map((d) => <li key={d.id} className="flex items-center justify-between gap-3 py-2.5"><span>{niceDate(d.date)}<span className="block text-sm text-soft">{d.booking ? <Link className="link" href={`/bookings/${d.booking.id}`}>{d.booking.ref}</Link> : d.reason}</span></span>{!d.booking && <ActionForm action={unblock.bind(null, d.id)} submit="Free" submitClass="btn-small" className="" />}</li>)}{!h.days.length && <li className="py-3 text-soft">Free every day.</li>}</ul>
            <ActionForm action={blockDays.bind(null, h.id)} submit="Block days" submitClass="btn-line" className="space-y-3">
              <div className="grid grid-cols-[2fr_1fr] gap-3"><Field label="From"><input name="date" type="date" min={today()} className="input" required /></Field><Field label="Days"><input name="days" type="number" min={1} max={60} defaultValue={1} className="input" required /></Field></div>
              <Field label="Reason"><input name="reason" className="input" placeholder="e.g. Repairs" maxLength={100} /></Field>
            </ActionForm>
          </section>
        </div>}
      </div>
    </div>
  );
}

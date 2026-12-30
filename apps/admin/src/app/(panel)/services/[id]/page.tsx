import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@hearse/core/components/ActionForm";
import { FilePicker } from "@hearse/core/components/FilePicker";
import { Field } from "@hearse/core/components/ui";
import { requireStaff } from "@hearse/core/lib/auth";
import { db } from "@hearse/core/lib/db";
import { saveService } from "../../actions";

export default async function ServiceEdit({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params, s = id === "new" ? null : await db.service.findUnique({ where: { id } });
  if (id !== "new" && !s) notFound();
  return (
    <div className="max-w-2xl">
      <Link href="/services" className="link text-sm">Services</Link>
      <h1 className="mb-6 mt-3 font-display text-3xl">{s?.name ?? "Add service"}</h1>
      <ActionForm action={saveService.bind(null, s?.id ?? null)} submit="Save service" className="panel space-y-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name"><input name="name" className="input" required defaultValue={s?.name} /></Field>
          <Field label="Group" hint="e.g. People, Transport, Equipment"><input name="category" className="input" required defaultValue={s?.category} /></Field>
          <Field label="Price (GH₵)"><input name="price" inputMode="decimal" className="input" required defaultValue={s ? s.price / 100 : ""} /></Field>
          <Field label="Price is per" hint="e.g. team, bus per day, chair"><input name="unit" className="input" required defaultValue={s?.unit} /></Field>
          <Field label="Most a family can order"><input name="maxQty" type="number" min={1} className="input" required defaultValue={s?.maxQty ?? 1} /></Field>
        </div>
        <Field label="Description"><textarea name="description" rows={3} className="input" required defaultValue={s?.description} /></Field>
        <div><span className="label">Photo</span>{s?.imageKey && <img src={`/api/files/${s.imageKey}`} alt="" className="mb-3 h-32 rounded-md" />}<FilePicker name="photo" /></div>
        <label className="flex items-center gap-2.5 font-semibold"><input type="checkbox" name="published" defaultChecked={s?.published} className="size-4.5 accent-ox" />Show on the site</label>
      </ActionForm>
    </div>
  );
}

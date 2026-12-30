import { ActionForm } from "@hearse/core/components/ActionForm";
import { RegisterFields } from "@hearse/core/components/RegisterFields";
import { requireOwner } from "@hearse/core/lib/auth";
import { db } from "@hearse/core/lib/db";
import { displayPhone } from "@hearse/core/lib/phone";
import { addStaff, toggleStaff } from "../actions";

export default async function Staff() {
  const me = await requireOwner();
  const list = await db.user.findMany({ where: { role: { not: "CUSTOMER" } }, omit: { passwordHash: true }, orderBy: { name: "asc" } });
  return (
    <div className="max-w-4xl"><h1 className="mb-6 font-display text-3xl">Staff</h1>
      <ul className="panel divide-y divide-line">{list.map((u) => <li key={u.id} className="flex items-center justify-between gap-4 px-5 py-4"><span><b>{u.name}</b><span className="block text-sm text-soft">{u.role === "OWNER" ? "Owner" : "Staff"}, {displayPhone(u.phone)}{!u.isActive && ", switched off"}</span></span>{u.id !== me.id && <ActionForm action={toggleStaff.bind(null, u.id)} submit={u.isActive ? "Switch off" : "Switch on"} submitClass="btn-small" className="" />}</li>)}</ul>
      <section className="panel mt-8 max-w-lg p-5"><h2 className="mb-4 text-lg font-semibold">Add someone</h2><ActionForm action={addStaff} submit="Add"><RegisterFields /><label className="flex items-center gap-2.5"><input type="checkbox" name="owner" className="size-4.5 accent-ox" />Owner: can also change settings and staff</label></ActionForm></section>
    </div>
  );
}

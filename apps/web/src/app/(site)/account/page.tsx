import Link from "next/link";
import { ActionForm } from "@hearse/core/components/ActionForm";
import { Field, PageHead, Status } from "@hearse/core/components/ui";
import { requireUser } from "@hearse/core/lib/auth";
import { db } from "@hearse/core/lib/db";
import { cedis, liveStatus, niceDate } from "@hearse/core/lib/format";
import { displayPhone } from "@hearse/core/lib/phone";
import { changePassword, logout, saveProfile } from "@hearse/core/lib/auth-actions";

export const metadata = { title: "Your account" };
export default async function Account() {
  const u = await requireUser();
  const list = await db.booking.findMany({ where: { userId: u.id }, include: { hearse: true }, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <>
    <PageHead title="Your bookings" tone="birisi" stamp="keep" />
    <div className="wrap py-12">
      <form action={logout} className="flex items-center justify-between gap-4"><p className="text-lg">Signed in as <b>{u.name}</b></p><button className="btn-line">Sign out</button></form>
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {list.map((b) => (
          <li key={b.id}><Link href={`/booking/${b.ref}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4 hover:bg-mist">
            <span><b>{b.hearse?.name ?? "Services"}</b><span className="block text-sm text-soft">{b.ref}. {niceDate(b.date)}, in memory of {b.deceasedName}</span></span>
            <span className="flex items-center gap-4"><span className="tabular-nums">{cedis(b.total)}</span><Status value={liveStatus(b)} /></span>
          </Link></li>
        ))}
        {!list.length && <li className="py-6 text-soft">You have no bookings yet. <Link href="/book" className="link">Book a hearse</Link></li>}
      </ul>
      <div className="mt-14 grid gap-12 md:grid-cols-2">
        <section><h2 className="mb-5 font-display text-3xl">Your details</h2><ActionForm action={saveProfile} submit="Save details" submitClass="btn-line">
          <Field label="Full name"><input name="name" className="input" required defaultValue={u.name} autoComplete="name" /></Field>
          <Field label="Phone"><input name="phone" type="tel" className="input" required defaultValue={displayPhone(u.phone)} autoComplete="tel" /></Field>
          <Field label="Email (optional)"><input name="email" type="email" className="input" defaultValue={u.email ?? ""} autoComplete="email" /></Field>
        </ActionForm></section>
        <section><h2 className="mb-5 font-display text-3xl">Password</h2><ActionForm action={changePassword} submit="Change password" submitClass="btn-line">
          <Field label="Current password"><input name="current" type="password" className="input" required autoComplete="current-password" /></Field>
          <Field label="New password" hint="At least 8 characters."><input name="password" type="password" className="input" required minLength={8} maxLength={72} autoComplete="new-password" /></Field>
        </ActionForm></section>
      </div>
    </div>
    </>
  );
}

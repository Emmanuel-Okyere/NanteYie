import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@hearse/core/components/ActionForm";
import { Field, Status } from "@hearse/core/components/ui";
import { requireStaff } from "@hearse/core/lib/auth";
import { paidOf } from "@hearse/core/lib/bookings";
import { db } from "@hearse/core/lib/db";
import { cedis, liveStatus, METHODS, niceDate, stamp } from "@hearse/core/lib/format";
import { fullPlace } from "@hearse/core/lib/places";
import { displayPhone } from "@hearse/core/lib/phone";
import * as act from "../../actions";

export default async function BookingAdmin({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const [b, hearses] = await Promise.all([
    db.booking.findUnique({ where: { id }, include: { hearse: true, user: { omit: { passwordHash: true } }, items: { orderBy: { sort: "asc" } }, payments: { where: { status: "SUCCESS" }, include: { staff: { select: { name: true } } }, orderBy: { paidAt: "asc" } }, documents: true } }),
    db.hearse.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!b) notFound();
  const status = liveStatus(b), paid = paidOf(b.payments), open = !["CANCELLED", "COMPLETED"].includes(status);
  const row = (k: string, v: React.ReactNode) => <div className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr]"><dt className="text-soft">{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>;
  const box = (title: string, body: React.ReactNode) => <section className="panel p-5"><h2 className="mb-4 text-lg font-semibold">{title}</h2>{body}</section>;
  return (
    <div className="max-w-6xl">
      <Link href="/bookings" className="link text-sm">Bookings</Link>
      <div className="mt-3 flex flex-wrap items-center gap-4"><h1 className="font-display text-3xl">{b.ref}</h1><Status value={status} /></div>
      {b.attention && <p className="mt-4 rounded-md border border-ox/30 bg-rose-mist px-4 py-3 font-semibold text-ox-dark">{b.attention}</p>}
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          {box("Booking", <dl className="divide-y divide-line border-t border-line text-[15px]">
            {row("Contact", <>{b.contactName}, <a className="link" href={`tel:${b.phone}`}>{displayPhone(b.phone)}</a>{b.email && <><br />{b.email}</>}</>)}
            {row("In memory of", b.deceasedName)}
            {row("Date", `${niceDate(b.date)}, ${b.time}, ${b.days} ${b.days === 1 ? "day" : "days"}`)}
            {row("Hearse", b.hearse?.name ?? "None, services only")}
            {row("Collect from", fullPlace(b.pickupTown, b.pickupDetail))}
            {row("Going to", fullPlace(b.destTown, b.destDetail))}
            {b.km > 0 && row("Distance", <>{b.km} km{b.kmEstimated ? ". Estimated, because the map service was not answering" : " by road"}{b.pickupLat !== null && b.destLat !== null && <><br /><a className="link" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&origin=${b.pickupLat},${b.pickupLng}&destination=${b.destLat},${b.destLng}`}>Open directions in Google Maps</a></>}</>)}
            {b.notes && row("Notes", <span className="whitespace-pre-line">{b.notes}</span>)}
            {row("Documents", b.documents.length ? b.documents.map((d) => <a key={d.id} className="link block break-all" target="_blank" href={`/api/files/${d.key}`}>{d.name}</a>) : "None sent")}
            {row("Booked", `${stamp(b.createdAt)} by ${b.user.name}`)}
          </dl>)}
          {box("Price and payments", <>
            <ul className="space-y-2 text-[15px] tabular-nums">
              {b.items.map((i) => <li key={i.id} className="flex justify-between gap-4"><span>{i.label}{i.qty > 1 && !/day|km/.test(i.label) ? ` × ${i.qty}` : ""}</span><span>{cedis(i.amount)}</span></li>)}
              <li className="flex justify-between border-t border-line pt-2 font-semibold"><span>Total (deposit {cedis(b.deposit)})</span><span>{cedis(b.total)}</span></li>
              {b.payments.map((p) => <li key={p.id} className="flex justify-between gap-4 text-soft"><span>{METHODS[p.method]}, {stamp(p.paidAt!)}{p.staff && `, ${p.staff.name}`}{p.note && `. ${p.note}`}</span><span>{cedis(p.amount)}</span></li>)}
              <li className="flex justify-between font-semibold"><span>{paid > b.total ? "Overpaid" : "Left to pay"}</span><span>{cedis(Math.abs(b.total - paid))}</span></li>
            </ul>
            {status !== "CANCELLED" && <div className="mt-6 grid gap-6 border-t border-line pt-5 md:grid-cols-2">
              <ActionForm action={act.addPayment.bind(null, b.id)} submit="Record payment" submitClass="btn-line" className="space-y-3">
                <Field label="Amount received (GH₵)"><input name="amount" inputMode="decimal" className="input" required /></Field>
                <Field label="How"><select name="method" className="input"><option value="CASH">Cash</option><option value="MOMO">Mobile money</option><option value="BANK">Bank transfer</option></select></Field>
                <Field label="Note (optional)"><input name="note" className="input" maxLength={200} /></Field>
              </ActionForm>
              {open && <ActionForm action={act.adjust.bind(null, b.id)} submit="Add to price" submitClass="btn-line" className="space-y-3">
                <Field label="Extra charge or discount"><input name="label" className="input" required maxLength={100} placeholder="e.g. Extra stop in Tema" /></Field>
                <Field label="Amount (GH₵)" hint="Start with a minus for a discount."><input name="amount" className="input" required /></Field>
              </ActionForm>}
            </div>}
          </>)}
        </div>
        <div className="space-y-6">
          {open && box("Next step", <div className="flex flex-wrap items-start gap-3">
            {status !== "CONFIRMED" && <ActionForm action={act.confirm.bind(null, b.id)} submit="Confirm booking" className="space-y-3" confirm={paid < b.deposit ? "The deposit hasn't been paid. Confirm anyway and tell the family?" : undefined} />}
            {status === "CONFIRMED" && <ActionForm action={act.complete.bind(null, b.id)} submit="Mark as completed" className="space-y-3" />}
            <ActionForm action={act.cancel.bind(null, b.id)} submit="Cancel booking" submitClass="btn-line text-ox" className="space-y-3" confirm={`Cancel ${b.ref} and tell the family?${paid ? " Refunds are not automatic: send the money back in Paystack or by hand." : ""}`} />
          </div>)}
          {open && box("Driver", <ActionForm action={act.setDriver.bind(null, b.id)} submit="Save" submitClass="btn-line" className="space-y-3">
            <Field label="Driver's name"><input name="driverName" className="input" defaultValue={b.driverName ?? ""} maxLength={100} /></Field>
            <Field label="Driver's phone"><input name="driverPhone" type="tel" className="input" defaultValue={displayPhone(b.driverPhone)} /></Field>
            <Field label="Private notes" hint="The family sees the driver but not these notes."><textarea name="staffNotes" rows={3} className="input" defaultValue={b.staffNotes ?? ""} maxLength={2000} /></Field>
          </ActionForm>)}
          {open && box("Move booking", <ActionForm action={act.move.bind(null, b.id)} submit="Move and tell the family" submitClass="btn-line" className="space-y-3">
            {b.hearseId && <Field label="Hearse"><select name="hearseId" className="input" defaultValue={b.hearseId}>{hearses.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select></Field>}
            <div className="grid grid-cols-3 gap-3"><Field label="Date"><input name="date" type="date" className="input" required defaultValue={b.date} /></Field><Field label="Time"><input name="time" type="time" className="input" required defaultValue={b.time} /></Field><Field label="Days"><input name="days" type="number" min={1} max={60} className="input" required defaultValue={b.days} /></Field></div>
            <p className="text-sm text-soft">The price stays the same. Add a charge or discount if it should change.</p>
          </ActionForm>)}
        </div>
      </div>
    </div>
  );
}

import { notFound } from "next/navigation";
import { requireUser } from "@hearse/core/lib/auth";
import { db } from "@hearse/core/lib/db";
import { getSettings } from "@hearse/core/lib/settings";
import { dueNow, paidOf } from "@hearse/core/lib/bookings";
import { paystackOn } from "@hearse/core/lib/paystack";
import { fullPlace } from "@hearse/core/lib/places";
import { displayPhone } from "@hearse/core/lib/phone";
import { cedis, liveStatus, METHODS, niceDate, stamp } from "@hearse/core/lib/format";
import { ActionForm } from "@hearse/core/components/ActionForm";
import { FilePicker } from "@hearse/core/components/FilePicker";
import { cloth, Seam, Status } from "@hearse/core/components/ui";
import { addDocument, pay } from "./actions";

export const metadata = { title: "Your booking", robots: { index: false } };

export default async function BookingPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ new?: string; paid?: string }> }) {
  const user = await requireUser();
  const { ref } = await params, q = await searchParams;
  const [s, b] = await Promise.all([getSettings(), db.booking.findUnique({ where: { ref }, include: { hearse: true, items: { orderBy: { sort: "asc" } }, payments: { where: { status: "SUCCESS" }, orderBy: { paidAt: "asc" } }, documents: true } })]);
  if (!b || b.userId !== user.id) notFound();
  const status = liveStatus(b);
  const paid = paidOf(b.payments), due = dueNow(b), closed = status === "CANCELLED";
  const say: Record<string, string> = {
    PENDING_PAYMENT: `Pay the deposit to hold this date. Unpaid bookings are released after ${s.holdMinutes} minutes.`,
    REQUESTED: b.attention && paid ? "We have your payment. We need to check the date with you and will call you shortly." : "Our team has your booking and will call you to confirm it.",
    CONFIRMED: "Your date is held. Keep this page, as it is where you find your driver and pay any balance.",
    COMPLETED: "Thank you for trusting us with this journey.",
    CANCELLED: "This booking was cancelled. Call us if this is a mistake.",
    EXPIRED: `This booking was not ${paystackOn() ? "paid" : "confirmed"} in time, so the date was released. ${paystackOn() ? "If the date is still free, you can pay now to take it back." : "Please call us or make a new booking."}`,
  };
  const step = status === "COMPLETED" ? 4 : status === "CONFIRMED" ? (b.driverName ? 3 : 2) : 1;
  const row = (k: string, v: React.ReactNode) => <div className="grid gap-1 py-3.5 sm:grid-cols-[11rem_1fr]"><dt className="text-soft">{k}</dt><dd>{v}</dd></div>;
  return (
    <>
    <div className={cloth(closed || status === "EXPIRED" ? "kuntun" : "birisi")}><div className="wrap max-w-5xl py-14">
      {q.new && status !== "EXPIRED" && <p className="pop mb-6 text-lg text-white/85">Thank you, {b.contactName}. We are sorry for your loss.</p>}
      {q.paid === "no" && !paid && <p className="mb-6 rounded-md bg-rose-mist px-4 py-3 font-medium text-ox-dark">The payment didn't go through. If money left your account, wait a minute and refresh this page.</p>}
      <div className="flex flex-wrap items-center gap-4"><h1 className="pop font-display text-5xl leading-none sm:text-6xl">{b.deceasedName}</h1><Status value={status} /></div>
      <p className="mt-4 max-w-2xl text-lg text-white/85">Booking {b.ref}. {say[status]}</p>
      {!closed && status !== "EXPIRED" && (
        <ol className="relative mt-12 grid grid-cols-4 gap-2 text-center text-sm sm:text-base">
          <li aria-hidden className="absolute left-[12.5%] right-[12.5%] top-[.6rem] h-1 bg-white/25"><svg viewBox="0 0 100 4" preserveAspectRatio="none" className="block h-1" style={{ width: `${((step - 1) / 3) * 100}%` }}><path d="M0 2H100" stroke="var(--color-gold)" strokeWidth="4" pathLength={1} className="draw" /></svg></li>
          {["Booked", "Confirmed", "Driver ready", "Journey made"].map((t, i) => <li key={t} aria-current={i + 1 === step ? "step" : undefined} className="relative"><span className={`mx-auto mb-3 block size-6 rounded-full border-4 border-birisi ${i < step ? "bg-gold" : "bg-white/40"}`} /><span className={i < step ? "font-semibold" : "text-white/75"}>{t}</span></li>)}
        </ol>
      )}
      </div></div>
      <Seam />
      <div className="wrap max-w-5xl pb-16">
      <div className="mt-10 grid gap-10 md:grid-cols-[1.6fr_1fr]">
        <div className="space-y-10">
          <dl className="divide-y divide-line border-y border-line">
            {row("Date", `${niceDate(b.date)}, ${b.time}${b.days > 1 ? `, for ${b.days} days` : ""}`)}
            {b.hearse && row("Hearse", b.hearse.name)}
            {row("Collect from", fullPlace(b.pickupTown, b.pickupDetail))}
            {row("Going to", fullPlace(b.destTown, b.destDetail))}
            {b.driverName && row("Driver", <>{b.driverName}{b.driverPhone && <> <a className="link" href={`tel:${b.driverPhone}`}>{displayPhone(b.driverPhone)}</a></>}</>)}
          </dl>
          {!closed && (
            <section>
              <h2 className="font-display text-3xl">Burial permit</h2>
              <p className="mt-1 text-soft">Send a photo or PDF. Only you and our staff can see it.</p>
              {b.documents.length > 0 && <ul className="mt-4 space-y-2">{b.documents.map((d) => <li key={d.id}><a className="link break-all" target="_blank" href={`/api/files/${d.key}`}>{d.name}</a></li>)}</ul>}
              {b.documents.length < 5 && <ActionForm action={addDocument.bind(null, b.ref)} submit="Send document" submitClass="btn-line" className="mt-4 space-y-3"><FilePicker name="file" pdf required /></ActionForm>}
            </section>
          )}
        </div>
        <aside className="space-y-4">
          <div className="panel p-6">
            <ul className="space-y-2.5 text-[15px]">{b.items.map((i) => <li key={i.id} className="flex justify-between gap-4"><span>{i.label}{i.qty > 1 && !/day|km/.test(i.label) ? ` × ${i.qty}` : ""}</span><span className="tabular-nums">{cedis(i.amount)}</span></li>)}</ul>
            <div className="mt-4 space-y-1.5 border-t border-line pt-4 tabular-nums">
              <p className="flex justify-between font-semibold"><span>Total</span><span>{cedis(b.total)}</span></p>
              {b.payments.map((p) => <p key={p.id} className="flex justify-between text-sm text-soft"><span>{METHODS[p.method]}, {stamp(p.paidAt!)}</span><span>{cedis(p.amount)}</span></p>)}
              <p className="flex justify-between"><span>Left to pay</span><span>{cedis(Math.max(0, b.total - paid))}</span></p>
            </div>
            {!closed && due.amount > 0 && paystackOn() && <ActionForm action={pay.bind(null, b.ref)} submit={`Pay ${due.what} ${cedis(due.amount)}`} submitClass="btn-primary w-full" className="mt-5 space-y-3" />}
          </div>
          {s.phone && <p className="text-sm text-soft">Need a change? Call <a className="link" href={`tel:${s.phone}`}>{displayPhone(s.phone)}</a></p>}
        </aside>
      </div>
    </div>
    </>
  );
}

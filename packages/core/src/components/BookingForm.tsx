"use client";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { cedis, dayList, isDate, niceDate } from "../lib/format";
import { shortName, type Spot } from "../lib/places";
import { quote, type Rates } from "../lib/quote";
import { Flash, type Result } from "./ActionForm";
import { Calendar } from "./Calendar";
import { LocationField } from "./LocationField";
import { useTrip } from "../lib/useTrip";
import { DateTaken } from "./DateTaken";
import { cloth, Field, Seam } from "./ui";

const RouteMap = dynamic(() => import("./RouteMap"), { ssr: false });
const DRAFT = "booking-draft";
const spot = (raw?: string): Spot | null => { try { const s = JSON.parse(raw || "null"); return s && typeof s.name === "string" && Number.isFinite(s.lat) && Number.isFinite(s.lng) ? s : null; } catch { return null; } };
type Props = {
  action: (s: Result, fd: FormData) => Promise<Result>;
  /** Someone in the office filling it in for a family */
  staff?: boolean;
  hearses: (Rates & { id: string })[];
  services: { id: string; name: string; price: number; unit: string; maxQty: number }[];
  taken: Record<string, string[]>;
  depositPct: number; phone: string | null; online: boolean; resume: boolean; me: { name: string; phone: string; email: string } | null; first: string; last: string; maxDays: number; time: string;
  start: { hearseId: string; serviceId?: string; date: string; days: number };
};

export function BookingForm({ action, staff, hearses, services, taken, phone, depositPct, online, resume, me, first, last, maxDays, time, start }: Props) {
  const [state, act, pending] = useActionState(action, null);
  const [hearseId, setHearse] = useState(start.hearseId);
  const [from, setFrom] = useState<Spot | null>(null);
  const [to, setTo] = useState<Spot | null>(null);
  const [date, setDate] = useState(start.date);
  const [days, setDays] = useState(start.days);
  const [qty, setQty] = useState<Record<string, number>>(start.serviceId ? { [start.serviceId]: 1 } : {});

  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);

  // Signing in happens on another page: put back what was filled in before it
  useEffect(() => {
    const raw = resume && me ? sessionStorage.getItem(DRAFT) : null;
    if (!raw || !form.current) {
      if (staff) return;
      // the journey set on the home page
      try { const j = JSON.parse(sessionStorage.getItem("journey") ?? "{}"); setFrom(spot(JSON.stringify(j.from))); setTo(spot(JSON.stringify(j.to))); } catch { /* start empty */ }
      return;
    }
    sessionStorage.removeItem(DRAFT);
    const d = JSON.parse(raw) as Record<string, string>;
    if (d.hearseId !== undefined && (!d.hearseId || hearses.some((h) => h.id === d.hearseId))) setHearse(d.hearseId);
    setFrom(spot(d.pickup));
    setTo(spot(d.dest));
    if (d.date) setDate(d.date);
    if (d.days) setDays(Number(d.days));
    setQty(Object.fromEntries(services.map((s) => [s.id, Number(d[`service:${s.id}`]) || 0])));
    for (const k of ["time", "pickupDetail", "destDetail", "deceasedName", "notes"]) {
      const el = form.current.elements.namedItem(k);
      if (d[k] && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) el.value = d[k];
    }
  }, [resume, me, hearses, services, staff]);

  const hearse = hearses.find((h) => h.id === hearseId) ?? null;
  const { trip, ready, error, retry } = useTrip(from, to);
  const km = hearse && trip ? trip.km : 0, unmeasured = !!hearse && !(trip && ready);
  const q = quote({ hearse, days, km, depositPct, services: services.map((s) => ({ ...s, qty: qty[s.id] ?? 0 })) });
  const clash = (id: string) => isDate(date) && dayList(date, days).some((d) => taken[id]?.includes(d));
  const blocked = !!hearse && clash(hearse.id);
  const one = hearses.length === 1 ? hearses[0]! : null; // nothing to choose between, so families choose a day
  // the server may know a newer distance than the one on screen
  const refused = state?.error;
  useEffect(() => { if (refused) retry(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [state]);
  const legend = "mb-6 font-display text-3xl sm:text-4xl";

  return (
    <form ref={form} action={act} className="grid gap-10 py-12 lg:grid-cols-[1.7fr_1fr]"
      onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget);
        if (!me) {
          sessionStorage.setItem(DRAFT, JSON.stringify(Object.fromEntries(fd)));
          router.push(`/login?next=${encodeURIComponent("/book?resume=1")}`);
          return;
        }
        startTransition(() => act(fd));
      }}>
      <div className="space-y-12">
        <fieldset>
          <legend className={legend}>{one ? "Choose the day" : "Date and hearse"}</legend>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Date"><input type="date" name="date" className="input" required min={first} max={last} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            <Field label="Pickup time"><input type="time" name="time" className="input" required defaultValue={time} /></Field>
            <Field label="Number of days"><select name="days" className="input" value={days} onChange={(e) => setDays(Number(e.target.value))}>{Array.from({ length: maxDays }, (_, i) => <option key={i}>{i + 1}</option>)}</select></Field>
          </div>
          {one && hearse && <div className="mt-6 max-w-md rounded-md border border-line p-4"><Calendar taken={taken[one.id] ?? []} date={date} days={days} today={first} last={last} onPick={setDate} /></div>}
          {one && blocked && <div className="mt-4 max-w-md"><DateTaken staff={staff} taken={taken[one.id] ?? []} date={date} days={days} today={first} last={last} phone={phone} onPick={setDate} /></div>}
          {one && !services.length ? <input type="hidden" name="hearseId" value={one.id} /> : <div className="mt-6 space-y-2.5" role="radiogroup" aria-label="Hearse">
            {[...hearses, ...(services.length ? [null] : [])].map((h) => {
              const off = !!h && !one && clash(h.id);
              return (
                <label key={h?.id ?? "none"} className={`flex min-h-14 items-center gap-3.5 rounded-md border px-4 py-3 ${off ? "border-line text-soft" : "cursor-pointer border-[#c4c2cb] hover:border-ink has-checked:border-ox has-checked:bg-rose-mist"}`}>
                  <input type="radio" name="hearseId" value={h?.id ?? ""} checked={hearseId === (h?.id ?? "")} disabled={off} onChange={() => setHearse(h?.id ?? "")} className="size-4.5 accent-ox" />
                  <span className="flex-1 font-semibold">{h ? (one ? "With our hearse" : h.name) : "No hearse, services only"}</span>
                  {h && <span className="text-sm">{off ? "Taken" : `${cedis(h.dayRate)} a day`}</span>}
                </label>
              );
            })}
          </div>}
        </fieldset>

        <fieldset>
          <legend className={legend}>Journey</legend>
          <div className="space-y-6">
            <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
              <LocationField label="Collect from" name="pickup" value={from} onChange={setFrom} required />
              <Field label="Ward, gate or directions (optional)"><input name="pickupDetail" className="input" maxLength={200} placeholder="e.g. Mortuary entrance, ask for Mr Owusu" /></Field>
            </div>
            <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
              <LocationField label="Final place" name="dest" value={to} onChange={setTo} required />
              <Field label="Church, family house or cemetery (optional)"><input name="destDetail" className="input" maxLength={200} placeholder="e.g. Service at the chapel, then the cemetery" /></Field>
            </div>
            {hearse && trip && ready && <input type="hidden" name="km" value={trip.km} />}
            {from && to && trip && ready && <RouteMap from={from} to={to} path={trip.path} />}
            <p className="text-sm text-soft">Places and distances come from OpenStreetMap. The places you look up are sent to its map services, without your name.</p>
            {error && <p role="alert" className="text-ox">{error} <button type="button" className="link cursor-pointer" onClick={retry}>Try again</button></p>}
          </div>
        </fieldset>

        {services.length > 0 && (
          <fieldset>
            <legend className={legend}>Other services</legend>
            <ul className="divide-y divide-line border-y border-line">{services.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-4 py-3.5">
                <label htmlFor={`s-${s.id}`}><span className="font-semibold">{s.name}</span><span className="block text-sm text-soft">{cedis(s.price)} per {s.unit}</span></label>
                <input id={`s-${s.id}`} name={`service:${s.id}`} type="number" inputMode="numeric" min={0} max={s.maxQty} value={qty[s.id] ?? 0} className="input w-20 text-center"
                  onChange={(e) => setQty({ ...qty, [s.id]: Math.min(s.maxQty, Math.max(0, Math.floor(Number(e.target.value)) || 0)) })} />
              </li>
            ))}</ul>
          </fieldset>
        )}

        <fieldset>
          <legend className={legend}>Your details</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name of the deceased"><input name="deceasedName" className="input" required maxLength={120} /></Field>
            {me && <>
              <Field label="Contact person"><input name="contactName" className="input" required maxLength={120} defaultValue={me.name} autoComplete="name" /></Field>
              <Field label="Contact phone"><input name="phone" type="tel" className="input" required defaultValue={me.phone} autoComplete="tel" placeholder="024 123 4567" /></Field>
              <Field label="Contact email (optional)"><input name="email" type="email" className="input" defaultValue={me.email} autoComplete="email" /></Field>
            </>}
            <Field label="Anything we should know (optional)" className="sm:col-span-2"><textarea name="notes" rows={3} maxLength={1000} className="input" /></Field>
          </div>
        </fieldset>
      </div>

      <aside>
        <div className="overflow-hidden rounded-lg border border-line bg-white shadow-[0_24px_60px_-30px_rgba(23,18,26,.55)] lg:sticky lg:top-24">
          <div className={`${cloth("birisi")} px-6 py-7`}>
            {hearse ? (
              <ol className="relative space-y-3 pl-7 font-display text-2xl leading-tight">
                <li aria-hidden key={`${from?.name}${to?.name}`} className="absolute bottom-3 left-[.4rem] top-3 w-0.5 bg-white/25"><svg viewBox="0 0 4 100" preserveAspectRatio="none" className="h-full w-full"><path d="M2 0V100" stroke="var(--color-gold)" strokeWidth="4" pathLength={1} className={from && to ? "draw" : "hidden"} /></svg></li>
                {[from, to].map((s, i) => <li key={i} className="relative break-words"><span aria-hidden className={`absolute -left-7 top-1.5 size-3.5 rounded-full border-2 border-gold ${i ? "bg-gold" : "bg-birisi"}`} />{s ? shortName(s.name) : <span className="text-white/60">{i ? "Final place" : "Collect from"}</span>}</li>)}
              </ol>
            ) : <p className="font-display text-2xl">Services only</p>}
            <p className="mt-4 text-white/80">{isDate(date) ? niceDate(date) : "Choose a date"}{km && !unmeasured ? `, ${km} km${trip?.estimated ? ", estimated" : " by road"}` : ""}</p>
          </div>
          <Seam still />
          <div className="p-6"><h2 className="font-display text-2xl">{staff ? "Price" : "Your price"}</h2>
          <ul className="mt-4 divide-y divide-line border-y border-line text-[15px]">
            {q.lines.map((l) => <li key={l.label} className="flex justify-between gap-4 py-3"><span>{l.label}{l.qty > 1 && !/day|km/.test(l.label) ? ` × ${l.qty}` : ""}</span><span className="shrink-0 tabular-nums">{cedis(l.amount)}</span></li>)}
            {!q.lines.length && <li className="py-3 text-soft">Choose a hearse or a service.</li>}
          </ul>
          <p className="mt-5 flex items-baseline justify-between font-semibold"><span>Total</span>{unmeasured ? <span className="font-normal text-soft">{from && to ? "Working it out" : "Choose both places"}</span> : <span key={q.total} className="pop font-display text-4xl tabular-nums text-ox">{cedis(q.total)}</span>}</p>
          {online && !unmeasured && <p className="mt-1 flex justify-between"><span>Deposit to pay now</span><span className="tabular-nums">{cedis(q.deposit)}</span></p>}
          <div className="mt-5 space-y-3">
            {blocked && <p className="text-sm font-medium text-ox">{one ? "Our hearse is not free then. Please choose another day." : `${hearse.name} is taken on this date. Choose another hearse or date.`}</p>}
            <Flash state={state} />
            <button className="btn-primary w-full" disabled={pending || blocked || !q.lines.length || (unmeasured && !!from && !!to)}>{pending && <Loader2 size={16} className="animate-spin" aria-hidden />}{!me ? "Sign in to continue" : staff ? "Save booking" : online ? "Book and pay deposit" : "Send booking"}</button>
            <p className="text-sm text-soft">{staff ? "The family gets a message once you save." : <>{online ? "You pay on Paystack's secure page, by mobile money or card." : "Nothing to pay now. We call you to confirm."} {trip?.estimated ? "Distance is estimated, and we agree any change with you first." : "We agree any change with you first."}</>}</p>
          </div></div>
        </div>
      </aside>
    </form>
  );
}

import Link from "next/link";
import { Phone } from "lucide-react";
import { db } from "@hearse/core/lib/db";
import { STAMPS, type StampName } from "@hearse/core/lib/adinkra";
import { takenDays } from "@hearse/core/lib/bookings";
import { getSettings } from "@hearse/core/lib/settings";
import { displayPhone } from "@hearse/core/lib/phone";
import { paystackOn } from "@hearse/core/lib/paystack";
import { bookingWindow, cedis } from "@hearse/core/lib/format";
import { savedTrip } from "@hearse/core/lib/maps";
import type { Spot } from "@hearse/core/lib/places";
import { siteContent, type Content } from "@hearse/core/lib/wording";
import { HearseCard } from "@/components/HearseCard";
import { HearsePicture } from "@hearse/core/components/HearseArt";
import { JourneyPlanner } from "@/components/JourneyPlanner";
import { cloth, Seam, Stamp } from "@hearse/core/components/ui";
import { Procession } from "@hearse/core/components/Procession";
import { Siren } from "@/components/Siren";
import { Van } from "@/components/Van";

export default async function Home() {
  const [s, all, services, taken, towns] = await Promise.all([
    getSettings(),
    db.hearse.findMany({ where: { published: true }, include: { images: { orderBy: { sort: "asc" } } }, orderBy: { dayRate: "asc" } }),
    db.service.findMany({ where: { published: true }, orderBy: { name: "asc" }, take: 6 }),
    takenDays(),
    db.place.findMany({ where: { kind: "TOWN" }, orderBy: { name: "asc" } }),
  ]);
  const lead = all.find((h) => h.images.length) ?? all[0], rest = all.filter((h) => h !== lead).slice(0, 4);
  const online = paystackOn(), one = all.length === 1;
  const { words: w, faqs, shown } = siteContent(s.content, { one, online, depositPct: s.depositPct });
  const steps: [StampName, string, string][] = [["road", w.step1Title, w.step1Text], ["keep", w.step2Title, w.step2Text], ["heart", w.step3Title, w.step3Text]];
  // the example journey on the map before a family sets their own
  const mine = (s.content ?? {}) as Content, spot = (name: string): Spot | null => { const t = towns.find((x) => x.name === name); return t ? { name: t.name, lat: t.lat, lng: t.lng } : null; };
  const from = mine.start?.from ?? spot("Accra"), to = mine.start?.to ?? spot("Kumasi");
  const start = { from, to, trip: from && to ? await savedTrip(s, from, to) : null };
  return (
    <>
      {/* The van arrives plain, is painted, then its roof lights turn and pick the stamps out of the dark */}
      <section className={`${cloth("night")} overflow-hidden`} data-lights="on">
        <Siren />
        <div className="wrap relative grid max-w-[90rem] items-center gap-4 pb-24 pt-14 lg:min-h-[min(calc(100svh-13rem),56rem)] lg:grid-cols-[1.3fr_1fr] lg:gap-6 lg:py-10">
          <div className="lit-text shield relative z-10 lg:order-2">
            <h1 className="font-display text-[3.4rem] leading-[.95] sm:text-8xl lg:text-[6.2rem] xl:text-[7.4rem]">{w.heroTitle}</h1>
            <p className="mt-5 font-display text-2xl text-gold sm:text-3xl">{w.heroLine}</p>
            <p className="mt-5 max-w-md text-lg text-white/80">{w.heroText}</p>
            <div className="mt-8 flex flex-wrap gap-3"><a href="#journey" className="btn-gold">Plan the journey</a><Link href="/hearses" className="btn-ghost">{one ? "See our hearse" : "See the hearses"}</Link></div>
          </div>
          <div className="drive -mx-3 mt-6 lg:order-1 lg:-ml-[4%] lg:mr-0 lg:mt-16"><Van beam /></div>
        </div>
      </section>
      {shown("procession") ? <Procession /> : <Seam />}

      <section id="journey" className="wrap py-20 sm:py-28">
        <JourneyPlanner phone={s.phone} {...bookingWindow(s)} maxDays={s.maxDays} towns={towns.map(({ name, lat, lng, kind }) => ({ name, lat, lng, kind }))} start={start} title={w.mapTitle} text={w.mapText} taken={taken} hearses={all.map(({ id, slug, name, dayRate, includedKm, perKm }) => ({ id, slug, name, dayRate, includedKm, perKm }))} />
      </section>

      {lead && (
        <section className="bg-mist py-20 sm:py-28">
          <div className="wrap">
            <div className="flex flex-wrap items-end justify-between gap-4"><h2 className="h-section">{one ? "Our hearse" : "The hearses"}</h2>{!one && <Link href="/hearses" className="link">See all {all.length}</Link>}</div>
            <article className="rise group mt-10 grid overflow-hidden rounded-lg bg-white lg:grid-cols-[1.7fr_1fr]">
              <HearsePicture hearse={lead} className="lg:aspect-auto lg:min-h-[28rem]" />
              <div className="flex flex-col p-7 sm:p-10">
                <h3 className="font-display text-4xl leading-tight">{lead.name}</h3>
                <p className="mt-4 text-lg text-soft">{lead.description}</p>
                <p className="mt-auto pt-8"><span className="text-3xl font-semibold">{cedis(lead.dayRate)}</span> <span className="text-soft">a day, {lead.includedKm} km included</span></p>
                <div className="mt-5 flex flex-wrap gap-3"><Link href={`/book?hearse=${lead.slug}`} className="btn-primary">Book this hearse</Link><Link href={one ? "/hearses" : `/hearses/${lead.slug}`} className="btn-line">{one ? "See free dates" : "Look closer"}</Link></div>
              </div>
            </article>
            {rest.length > 0 && <div className="mt-6 grid gap-6 sm:grid-cols-2">{rest.map((h) => <HearseCard key={h.id} h={h} />)}</div>}
          </div>
        </section>
      )}

      {shown("cloth") && <>
      <Seam />
      <section className={cloth("red")}>
        <div className="wrap py-20 sm:py-28">
          <h2 className="h-section max-w-3xl">{w.clothTitle}</h2>
          <p className="rise mt-6 max-w-xl text-lg text-white/90">{w.clothText}</p>
          <ul className="mt-14 grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-3">
            {Object.entries(STAMPS).map(([k, v]) => (
              <li key={k} className="group">
                <Stamp name={k as StampName} className="stamp h-20 text-ink transition-colors duration-300 [--stamp-hole:var(--color-ox)] group-hover:text-gold sm:h-28" />
                <h3 className="mt-5 font-display text-2xl leading-tight">{v.means}</h3><p className="mt-1 text-white/90">{v.line}</p><p className="mt-1 text-sm italic text-white/75" lang="ak">{v.name}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <Seam />
      </>}

      {shown("steps") && (
      <section className="wrap grid gap-12 py-20 sm:py-28 lg:grid-cols-[1fr_1.4fr]">
        <h2 className="h-section lg:sticky lg:top-32 lg:self-start">{w.stepsTitle}</h2>
        <ol className="relative space-y-16 pl-24 sm:pl-32">
          <span className="absolute bottom-4 left-[1.9rem] top-4 w-1.5 bg-line sm:left-[2.4rem]" aria-hidden /><span className="roadline absolute bottom-4 left-[1.9rem] top-4 w-1.5 bg-ox sm:left-[2.4rem]" aria-hidden />
          {steps.map(([stamp, t, d]) => (
            <li key={t} className="relative">
              <span className="absolute -left-24 top-0 grid size-16 place-items-center rounded-full bg-ink text-white [--stamp-hole:var(--color-ink)] sm:-left-32 sm:size-20"><Stamp name={stamp} className="stamp h-8 sm:h-10" /></span>
              <h3 className="font-display text-3xl sm:text-4xl">{t}</h3><p className="mt-3 max-w-lg text-lg text-soft">{d}</p>
            </li>
          ))}
        </ol>
      </section>
      )}

      {services.length > 0 && (
        <section className={cloth("birisi")}>
          <div className="wrap py-20 sm:py-28">
            <div className="flex flex-wrap items-end justify-between gap-4"><h2 className="h-section">Also for the day</h2><Link href="/services" className="font-semibold underline underline-offset-4">See all services</Link></div>
            <ul className="mt-10 grid gap-x-12 md:grid-cols-2">{services.map((x) => (
              <li key={x.id} className="rise flex justify-between gap-6 border-t border-white/25 py-6"><div><h3 className="font-display text-2xl">{x.name}</h3><p className="mt-1 text-white/80">{x.description}</p></div><p className="shrink-0 text-right"><span className="text-lg font-semibold text-gold">{cedis(x.price)}</span><span className="block text-sm text-white/75">per {x.unit}</span></p></li>
            ))}</ul>
          </div>
        </section>
      )}

      {shown("faq") && faqs.length > 0 && (
      <section className="bg-mist">
        <div className="wrap grid gap-10 py-20 sm:py-28 lg:grid-cols-[1fr_1.6fr]">
          <h2 className="h-section">{w.faqTitle}</h2>
          <div>{faqs.map(([q, a]) => (
            <details key={q} className="group border-t border-ink/20 last:border-b">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-5 text-xl font-semibold transition-colors hover:text-ox [&::-webkit-details-marker]:hidden">{q}<span aria-hidden className="text-3xl font-normal text-ox transition-transform duration-300 group-open:rotate-45">+</span></summary>
              <p className="pop max-w-prose pb-6 text-lg text-soft">{a}</p>
            </details>
          ))}</div>
        </div>
      </section>
      )}

      <Seam />
      <section className={cloth("kuntun")}>
        <div className="wrap flex flex-wrap items-center justify-between gap-8 py-16 sm:py-20">
          <h2 className="max-w-xl font-display text-4xl leading-tight sm:text-5xl">{w.closing}</h2>
          <div className="flex flex-wrap gap-3">{s.phone ? <a href={`tel:${s.phone}`} className="btn-gold"><Phone size={18} aria-hidden /> {displayPhone(s.phone)}</a> : <Link href="/contact" className="btn-gold">Talk to us</Link>}<Link href="/book" className="btn-ghost">Book a hearse</Link></div>
        </div>
      </section>
    </>
  );
}

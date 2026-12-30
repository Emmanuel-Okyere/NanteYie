"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cedis, dayList, isDate, niceDate } from "@hearse/core/lib/format";
import { shortName, type Spot, type Town } from "@hearse/core/lib/places";
import { quote, type Rates } from "@hearse/core/lib/quote";
import { DateTaken } from "@hearse/core/components/DateTaken";
import { LocationField } from "@hearse/core/components/LocationField";
import { Field } from "@hearse/core/components/ui";
import { useTrip, type Trip } from "@hearse/core/lib/useTrip";

/** A simplified outline of Ghana, longitude then latitude */
const BORDER = [[0.02, 11.02], [-0.05, 10.71], [0.37, 10.19], [0.37, 9.47], [0.46, 8.68], [0.71, 8.31], [0.49, 7.41], [0.57, 6.91], [0.84, 6.28], [1.2, 6.11], [1.0, 5.88], [0.3, 5.75], [-0.51, 5.34], [-1.06, 5.0], [-1.96, 4.71], [-2.86, 4.99], [-2.81, 5.39], [-3.24, 6.25], [-2.98, 7.38], [-2.56, 8.22], [-2.83, 9.64], [-2.96, 10.4], [-2.94, 10.96], [-1.2, 11.01], [-0.76, 10.94], [-0.44, 11.1]];
const at = (lng: number, lat: number): [number, number] => [Math.round((lng + 3.45) * 100), Math.round((11.3 - lat) * 100)];
const xy = (s: Spot) => at(s.lng, s.lat);
const tag = (s: Spot) => { const n = shortName(s.name); return n.length > 22 ? `${n.slice(0, 21).trim()}…` : n; };
const OUTLINE = `M${BORDER.map(([a, b]) => at(a!, b!).join(" ")).join("L")}Z`;
const LABELS = new Set(["Accra", "Kumasi", "Tamale", "Takoradi", "Ho", "Wa", "Bolgatanga", "Sunyani"]);
const LEFT = new Set(["Bolgatanga"]);

/** The real road, drawn on the simplified map */
const drawn = (path: [number, number][]) => `M${path.map(([lng, lat]) => `${((lng + 3.45) * 100).toFixed(1)} ${((11.3 - lat) * 100).toFixed(1)}`).join("L")}`;

/** Runs a number up or down to its new value */
function useCount(value: number) {
  const [shown, setShown] = useState(value), from = useRef(value);
  useEffect(() => {
    const start = performance.now(), a = from.current;
    if (a === value) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { from.current = value; setShown(value); return; }
    let id = requestAnimationFrame(function step(t) {
      const k = Math.min(1, (t - start) / 900), v = Math.round(a + (value - a) * (1 - (1 - k) ** 3));
      from.current = v; setShown(v);
      if (k < 1) id = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(id);
  }, [value]);
  return shown;
}

type Props = {
  hearses: (Rates & { id: string; slug: string })[]; taken: Record<string, string[]>; towns: Town[]; start: { from: Spot | null; to: Spot | null; trip: Trip | null };
  first: string; last: string; maxDays: number; phone: string | null; title: string; text: string;
};
export function JourneyPlanner({ hearses, taken, towns, start, first, last, maxDays, phone, title, text }: Props) {
  const [from, setFrom] = useState(start.from);
  const [to, setTo] = useState(start.to);
  const [date, setDate] = useState("");
  const [days, setDays] = useState(1);
  const { trip, ready, error, retry } = useTrip(from, to, start.trip);
  const km = trip?.km ?? 0, shown = useCount(km), path = trip && ready ? drawn(trip.path) : "";
  const ends = [from, to].filter((x): x is Spot => !!x), [x1, y1] = from ? xy(from) : [0, 0], [x2, y2] = to ? xy(to) : [0, 0];
  const far = Math.hypot(x1 - x2, y1 - y2) > 14, lower = y1 > y2;
  const query = new URLSearchParams({ days: String(days), ...(isDate(date) ? { date } : {}) }).toString();
  // places stay in this browser tab, not in the page address
  const keep = () => sessionStorage.setItem("journey", JSON.stringify({ from, to }));
  const rows = hearses.map((h) => ({
    h, total: quote({ hearse: h, days, km, services: [], depositPct: 0 }).total,
    off: isDate(date) && dayList(date, days).some((d) => taken[h.id]?.includes(d)),
  })).sort((a, b) => Number(a.off) - Number(b.off) || a.total - b.total);
  const one = rows.length === 1 ? rows[0]! : null, dated = isDate(date) && date >= first && date <= last;

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
      <div className="mx-auto w-full max-w-md lg:max-w-none">
        <svg viewBox="-20 0 520 690" className="max-h-[78vh] w-full" aria-hidden>
          <defs><pattern id="map-cloth" width="360" height="200" patternUnits="userSpaceOnUse"><image href="/img/cloth.svg" width="360" height="200" opacity=".16" /></pattern></defs>
          <path d={OUTLINE} fill="var(--color-mist)" /><path d={OUTLINE} fill="url(#map-cloth)" stroke="var(--color-ink)" strokeWidth="3" strokeLinejoin="round" />
          {towns.map((t) => {
            const [x, y] = xy(t), on = ends.some((e) => Math.hypot(xy(e)[0] - x, xy(e)[1] - y) < 8), side = LEFT.has(t.name) || x > 330;
            return (
              <g key={t.name} className="group cursor-pointer" onClick={() => setTo({ name: t.name, lat: t.lat, lng: t.lng })}>
                <circle cx={x} cy={y} r="14" fill="transparent" /><circle cx={x} cy={y} r={on ? 0 : 3.5} fill="var(--color-ink)" className="transition-[r] group-hover:fill-ox group-hover:[r:7px]" />
                <text x={side ? x - 11 : x + 11} textAnchor={side ? "end" : "start"} y={y + 5} className={`text-[15px] font-semibold ${on ? "opacity-0" : LABELS.has(t.name) ? "opacity-60 group-hover:opacity-100" : "opacity-0 group-hover:opacity-100"}`} paintOrder="stroke" stroke="#fff" strokeWidth="5">{t.name}</text>
              </g>
            );
          })}
          <g key={path} pointerEvents="none">
            {path && far && <>
              <path d={path} fill="none" stroke="#fff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" className="draw" pathLength={1} />
              <path d={path} fill="none" stroke="var(--color-ox)" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" className="draw" pathLength={1} />
            </>}
            {ends.map((e, i) => {
              const [x, y] = xy(e), end = e === to, right = x > 260;
              return (
                <g key={i}>
                  {end && <circle cx={x} cy={y} r="9" fill="var(--color-ox)" className="pulse" opacity="0" />}
                  <circle cx={x} cy={y} r="9" fill={end ? "var(--color-ox)" : "#fff"} stroke={end ? "#fff" : "var(--color-ox)"} strokeWidth="4" />
                  <text x={x + (right ? -16 : 16)} y={y + (lower === !end ? 26 : -12)} textAnchor={right ? "end" : "start"} className="font-display text-[24px]" paintOrder="stroke" stroke="#fff" strokeWidth="7">{tag(e)}</text>
                </g>
              );
            })}
            {/* the van, seen from above */}
            {path && far && <g className="travel" style={{ offsetPath: `path("${path}")`, offsetDistance: "100%" }}><rect x="-21" y="-10" width="42" height="20" rx="6" fill="#fff" stroke="var(--color-ink)" strokeWidth="2.5" /><path d="M-19 -6H18M-19 6H18" stroke="var(--color-livery)" strokeWidth="3" /><rect x="7" y="-7" width="6" height="14" rx="2" fill="var(--color-ink)" /><circle cx="2" cy="0" r="6" fill="#12e08a" className="pulse" opacity="0" /><rect x="0" y="-7" width="4" height="14" rx="2" fill="var(--color-livery)" /></g>}
          </g>
        </svg>
        <p className="text-center text-sm text-soft max-lg:hidden">Tap any town to take the journey there.</p>
      </div>

      <div>
        <h2 className="h-section">{title}</h2>
        <p className="mt-4 max-w-md text-lg text-soft">{text}</p>
        <div className="mt-8 space-y-3">
          <LocationField label="Collect from" value={from} onChange={setFrom} />
          <LocationField label="Final place" value={to} onChange={setTo} />
          <div className="grid grid-cols-2 gap-4">
            <Field label="Date"><input type="date" className="input" min={first} max={last} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            <Field label="Days"><select className="input" value={days} onChange={(e) => setDays(Number(e.target.value))}>{Array.from({ length: maxDays }, (_, i) => <option key={i}>{i + 1}</option>)}</select></Field>
          </div>
        </div>
        <p className="mt-4 text-sm text-soft">Places and distances come from OpenStreetMap. The places you look up are sent to its map services, without your name.</p>
        {error
          ? <p className="mt-8 text-ox" role="alert">{error} <button type="button" className="link cursor-pointer" onClick={retry}>Try again</button></p>
          : <p className={`mt-8 flex items-baseline gap-3 transition-opacity ${ready ? "" : "opacity-40"}`}><span className="font-display text-6xl tabular-nums leading-none text-ox">{shown}</span><span className="text-lg text-soft">{trip?.estimated ? "km, estimated" : "km by road"}</span></p>}
        {one ? (
          <div className="mt-5 border-t-2 border-ink pt-6">
            {dated && one.off
              ? <DateTaken taken={taken[one.h.id] ?? []} date={date} days={days} today={first} last={last} phone={phone} onPick={setDate} />
              : <div role="status">
                  {dated && <p key={date + days} className="pop mb-3 flex items-center gap-3 font-display text-2xl leading-snug"><span className="size-3 shrink-0 rounded-full bg-livery" aria-hidden />Our hearse is free on {niceDate(date)}{days > 1 ? ` for ${days} days` : ""}.</p>}
                  <p className={ready ? "" : "opacity-40"}><span key={one.total} className="pop inline-block font-display text-5xl tabular-nums">{cedis(one.total)}</span> <span className="text-soft">for the whole journey</span></p>
                  <Link href={`/book?hearse=${one.h.slug}&${query}`} onClick={keep} className="btn-primary mt-6">{dated ? "Book this day" : "Choose a day and book"}</Link>
                </div>}
          </div>
        ) : (
        <ul className="mt-5 border-t-2 border-ink">
          {rows.slice(0, 5).map(({ h, total, off }) => (
            <li key={h.id} className="border-b border-line">
              {off
                ? <span className="flex items-center justify-between gap-4 py-4 text-soft"><span>{h.name}</span><span>Taken on this date</span></span>
                : <Link href={`/book?hearse=${h.slug}&${query}`} onClick={keep} className="group flex items-center justify-between gap-4 py-4 transition-[padding] hover:bg-rose-mist hover:px-4">
                    <span className="font-semibold">{h.name}</span><span className="flex items-center gap-4"><span key={total} className="pop text-lg font-semibold tabular-nums">{cedis(total)}</span><span className="text-sm font-semibold text-ox underline underline-offset-4">Book<span className="sr-only"> {h.name}</span></span></span>
                  </Link>}
            </li>
          ))}
          {!rows.length && <li className="py-4 text-soft">Our hearses will be listed here soon.</li>}
        </ul>
        )}
      </div>
    </div>
  );
}

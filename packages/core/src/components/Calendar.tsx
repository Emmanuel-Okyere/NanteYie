"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { addDays, dayList, isDate, niceDate } from "../lib/format";

const step = (month: string, n: number) => { const [y, m] = month.split("-").map(Number); return new Date(Date.UTC(y!, m! - 1 + n, 1)).toISOString().slice(0, 7); };

/** A month of free and taken days. Taken days can't be chosen. */
export function Calendar({ taken, date, days = 1, today, last, onPick }: { taken: string[]; date: string; days?: number; today: string; last: string; onPick: (d: string) => void }) {
  const [shown, setShown] = useState({ month: (isDate(date) ? date : today).slice(0, 7), date });
  // follow a date typed or picked somewhere else
  if (shown.date !== date) setShown({ month: isDate(date) && date >= today && date <= last ? date.slice(0, 7) : shown.month, date });
  const { month } = shown, first = `${month}-01`, lead = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  const count = Number(addDays(`${step(month, 1)}-01`, -1).slice(8)), busy = new Set(taken), chosen = new Set(isDate(date) ? dayList(date, days) : []);
  const go = (n: number) => setShown({ month: step(month, n), date });
  const arrow = "grid size-11 cursor-pointer place-items-center rounded-md hover:bg-mist disabled:cursor-default disabled:opacity-25";
  return (
    <div>
      <div className="flex items-center justify-between">
        <button type="button" className={arrow} disabled={month <= today.slice(0, 7)} onClick={() => go(-1)} aria-label="Earlier month"><ChevronLeft size={20} aria-hidden /></button>
        <p className="font-display text-xl" aria-live="polite">{new Date(`${first}T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}</p>
        <button type="button" className={arrow} disabled={month >= last.slice(0, 7)} onClick={() => go(1)} aria-label="Later month"><ChevronRight size={20} aria-hidden /></button>
      </div>
      <div key={month} className="pop mt-2 grid grid-cols-7 gap-1 text-center">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="pb-1 text-xs font-semibold text-soft" aria-hidden>{d}</span>)}
        {Array.from({ length: count }, (_, i) => {
          const d = addDays(first, i), gone = busy.has(d), out = d < today || d > last, on = chosen.has(d);
          return (
            <button key={d} type="button" disabled={gone || out} onClick={() => onPick(d)} aria-pressed={on} aria-label={`${niceDate(d)}${gone ? ", taken" : out ? "" : ", free"}`} style={i ? undefined : { gridColumnStart: lead + 1 }}
              className={`grid aspect-square min-h-10 w-full place-items-center rounded-md text-[15px] tabular-nums transition-colors ${on && !gone ? "bg-livery font-semibold text-white" : gone ? "bg-ox/10 text-ox line-through" : out ? "text-soft/45" : "cursor-pointer font-semibold hover:bg-livery/15"}`}>{i + 1}</button>
          );
        })}
      </div>
      <p className="mt-3 flex gap-5 text-sm text-soft"><span className="flex items-center gap-2"><span className="size-3.5 rounded-sm border border-line bg-white" aria-hidden />Free</span><span className="flex items-center gap-2"><span className="size-3.5 rounded-sm bg-ox/25" aria-hidden />Taken</span></p>
    </div>
  );
}

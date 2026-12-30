"use client";
import dynamic from "next/dynamic";
import { Loader2, LocateFixed, Map as MapIcon, MapPin } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { Spot } from "../lib/places";

const MapPicker = dynamic(() => import("./MapPicker").then((m) => m.MapPicker), { ssr: false });
type Answer = { places?: Spot[]; place?: Spot; error?: string };
export async function lookUp(body: { q: string } | { lat: number; lng: number }, signal?: AbortSignal): Promise<Answer> {
  try { return await (await fetch("/api/places", { method: "POST", body: JSON.stringify(body), signal })).json(); }
  catch { return { error: "We couldn't reach the map. Check your connection and try again." }; }
}

/** Find a place by typing, by standing there, or by pointing at the map */
export function LocationField({ label, name, value, onChange, required, clearable, placeholder = "Hospital, church, street or town" }: {
  label: string; name?: string; value: Spot | null; onChange: (s: Spot | null) => void; required?: boolean; clearable?: boolean; placeholder?: string;
}) {
  const id = useId(), input = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState<string | null>(null); // null while nobody is typing
  const [list, setList] = useState<Spot[]>([]), [active, setActive] = useState(-1);
  const [busy, setBusy] = useState<"" | "search" | "here">(""), [note, setNote] = useState(""), [map, setMap] = useState<{ at: Spot | null } | null>(null);
  const open = typed !== null;

  useEffect(() => {
    if (typed === null) return;
    const stop = new AbortController();
    const wait = setTimeout(async () => {
      setBusy("search");
      const r = await lookUp({ q: typed.trim() }, stop.signal);
      if (stop.signal.aborted) return;
      setBusy(""); setList(r.places ?? []); setActive(-1);
      setNote(r.error ?? (typed.trim().length > 2 && !r.places?.length ? "Nothing found. Try the town, or pick it on the map." : ""));
    }, typed ? 300 : 0);
    return () => { clearTimeout(wait); stop.abort(); };
  }, [typed]);
  useEffect(() => { input.current?.setCustomValidity(required && !value ? "Choose a place from the list, or pick it on the map." : ""); }, [required, value]);

  const pick = (s: Spot) => { onChange(s); setTyped(null); setList([]); setNote(""); setBusy(""); };
  function here() {
    if (!navigator.geolocation) return setNote("This browser can't share your location. Please type the place.");
    setBusy("here"); setNote("");
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      const r = await lookUp({ lat: coords.latitude, lng: coords.longitude });
      setBusy("");
      if (!r.place) return setNote(r.error ?? "We couldn't name your location. Please type the place.");
      pick(r.place);
      if (coords.accuracy > 300) { setNote("Your location is only approximate. Please check the pin."); setMap({ at: r.place }); }
    }, (e) => { setBusy(""); setNote(e.code === 1 ? "Location is switched off for this site. Allow it in your browser, or type the place." : "We couldn't find where you are. Please type the place."); }, { enableHighAccuracy: true, timeout: 12_000, maximumAge: 60_000 });
  }
  const tool = "inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-semibold text-ox hover:underline disabled:opacity-60";
  return (
    <div className="relative">
      <label htmlFor={id} className="label">{label}</label>
      <div className="relative">
        <MapPin size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-soft" aria-hidden />
        <input ref={input} id={id} className="input truncate pl-10 pr-10" role="combobox" aria-expanded={open && list.length > 0} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
          autoComplete="off" placeholder={placeholder} value={typed ?? value?.name ?? ""} required={required}
          onFocus={(e) => { setTyped(""); e.target.select(); }} onChange={(e) => setTyped(e.target.value)} onBlur={() => { setTyped(null); setList([]); setBusy((b) => (b === "search" ? "" : b)); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (list.length) setActive((active + (e.key === "ArrowDown" ? 1 : list.length + (active < 0 ? 1 : 0) - 1)) % list.length); }
            else if (e.key === "Enter" && open) { e.preventDefault(); const s = list[Math.max(0, active)]; if (s) { pick(s); input.current?.blur(); } }
            else if (e.key === "Escape") { setTyped(null); input.current?.blur(); }
          }} />
        {busy && <Loader2 size={18} className="absolute right-3 top-[.8rem] animate-spin text-soft" aria-label="Looking" />}
      </div>
      {open && list.length > 0 && (
        <ul id={`${id}-list`} role="listbox" aria-label={label} className="absolute inset-x-0 z-30 mt-1 max-h-80 overflow-auto rounded-md border border-line bg-white py-1 shadow-[0_18px_40px_-16px_rgba(23,18,26,.5)]">
          {list.map((s, i) => {
            const [first, ...rest] = s.name.split(", ");
            return (
              // the press must not take focus from the field, or the list closes before the click lands
              <li key={s.name + s.lat} id={`${id}-${i}`} role="option" aria-selected={i === active} onPointerDown={(e) => e.preventDefault()} onClick={() => { pick(s); input.current?.blur(); }} className={`cursor-pointer px-4 py-2.5 leading-snug hover:bg-mist ${i === active ? "bg-mist" : ""}`}>
                <span className="block font-semibold">{first}</span>{rest.length > 0 && <span className="block truncate text-sm text-soft">{rest.join(", ")}</span>}
              </li>
            );
          })}
        </ul>
      )}
      {name && <input type="hidden" name={name} value={value ? JSON.stringify(value) : ""} />}
      <div className="flex flex-wrap gap-x-5">
        <button type="button" className={tool} onClick={here} disabled={busy === "here"}>{busy === "here" ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <LocateFixed size={16} aria-hidden />}Use my location</button>
        <button type="button" className={tool} onClick={() => setMap({ at: value })}><MapIcon size={16} aria-hidden />Pick on map</button>
        {clearable && value && <button type="button" className={tool} onClick={() => onChange(null)}>Clear</button>}
      </div>
      <p role="status" className="text-sm font-medium text-ox empty:hidden">{note}</p>
      {map && <MapPicker title={label} start={map.at} onPick={(s) => { pick(s); }} onClose={() => setMap(null)} />}
    </div>
  );
}

/** The same field for plain forms in Admin */
export function LocationInput({ initial, ...rest }: { label: string; name: string; initial: Spot | null; required?: boolean; clearable?: boolean }) {
  const [value, setValue] = useState(initial);
  return <LocationField {...rest} value={value} onChange={setValue} />;
}

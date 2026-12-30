"use client";
import "leaflet/dist/leaflet.css";
import { Loader2, MapPin } from "lucide-react";
import type { Map as LeafletMap } from "leaflet";
import { useEffect, useRef, useState } from "react";
import { BOUNDS, type Spot } from "../lib/places";
import { lookUp } from "./LocationField";

const GHANA: [[number, number], [number, number]] = [[BOUNDS.south, BOUNDS.west], [BOUNDS.north, BOUNDS.east]];
/** The map pictures. OpenStreetMap asks to be told which site is using them, so this one sends our address (and nothing else). */
export async function drawMap(el: HTMLElement, wanted: () => boolean, options: object = {}) {
  const L = (await import("leaflet")).default;
  if (!wanted()) return null; // closed while the map code was loading
  const map = L.map(el, { maxBounds: L.latLngBounds(GHANA).pad(0.3), minZoom: 6, ...options });
  L.tileLayer(process.env.NEXT_PUBLIC_MAP_TILES || "https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19, referrerPolicy: "origin", attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
  }).addTo(map);
  return { L, map };
}

/** Move the map under the pin: easier with a thumb than dragging a marker */
export function MapPicker({ title, start, onPick, onClose }: { title: string; start: Spot | null; onPick: (s: Spot) => void; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null), el = useRef<HTMLDivElement>(null), map = useRef<LeafletMap | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [hint, setHint] = useState("Move the map until the pin is on the place.");
  useEffect(() => {
    let gone = false;
    box.current!.showModal();
    drawMap(el.current!, () => !gone).then((d) => {
      if (!d) return;
      const m = map.current = d.map;
      if (start) m.setView([start.lat, start.lng], 15); else m.fitBounds(GHANA);
    });
    return () => { gone = true; map.current?.remove(); map.current = null; };
  }, [start]);
  async function choose() {
    if (!map.current) return;
    // from far out, the pin can be many km from what was meant
    if (map.current.getZoom() < 12) { map.current.setZoom(14); setHint("Here is a closer look. Put the pin on the exact place, then press again."); return; }
    const c = map.current.getCenter();
    setBusy(true); setError("");
    const r = await lookUp({ lat: c.lat, lng: c.lng });
    setBusy(false);
    if (r.place) { onPick(r.place); onClose(); } else setError(r.error ?? "We couldn't read that place. Please try again.");
  }
  return (
    <dialog ref={box} onClose={onClose} aria-label={title} className="m-auto h-[min(44rem,92dvh)] w-[min(52rem,94vw)] overflow-hidden rounded-lg bg-white p-0 text-ink backdrop:bg-night/70 open:flex open:flex-col">
      <div className="flex items-center justify-between gap-4 px-5 py-4"><h2 className="font-display text-2xl leading-tight">{title}</h2><button type="button" className="btn-small" onClick={() => box.current!.close()}>Close</button></div>
      <div className="relative min-h-0 flex-1">
        <div ref={el} className="isolate h-full w-full bg-mist" />
        <MapPin size={46} strokeWidth={1.6} className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-[92%] fill-ox text-white drop-shadow-lg" aria-hidden />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <p className={error ? "font-medium text-ox" : "text-soft"} role="status">{error || hint}</p>
        <button type="button" className="btn-primary" disabled={busy} onClick={choose}>{busy && <Loader2 size={16} className="animate-spin" aria-hidden />}Use this place</button>
      </div>
    </dialog>
  );
}

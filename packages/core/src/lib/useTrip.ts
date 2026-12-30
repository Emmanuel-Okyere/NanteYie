"use client";
import { useEffect, useState } from "react";
import type { Spot } from "./places";

export type Trip = { km: number; path: [number, number][]; estimated: boolean };
const keyOf = (a: Spot | null, b: Spot | null) => (a && b ? [a.lat, a.lng, b.lat, b.lng].join() : "");

/** The charged road distance between two places, from the server. Keeps showing the last answer while the next one loads. */
export function useTrip(from: Spot | null, to: Spot | null, initial: Trip | null = null) {
  const key = keyOf(from, to);
  const [got, setGot] = useState<{ key: string; trip: Trip | null; error: string }>({ key: initial ? key : "", trip: initial, error: "" });
  const [again, setAgain] = useState(0);
  useEffect(() => {
    if (!key || (got.key === key && got.trip && !again)) return;
    const stop = new AbortController(), [a, b, c, d] = key.split(",").map(Number);
    fetch("/api/route", { method: "POST", body: JSON.stringify({ from: { lat: a, lng: b }, to: { lat: c, lng: d } }), signal: stop.signal })
      .then(async (r) => { const j = await r.json(); setGot((g) => (r.ok ? { key, trip: j, error: "" } : { key, trip: g.trip, error: j.error })); })
      .catch(() => { if (!stop.signal.aborted) setGot((g) => ({ key, trip: g.trip, error: "We couldn't work out the distance. Check your connection." })); });
    return () => stop.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new journey or a retry asks again
  }, [key, again]);
  return { trip: key ? got.trip : null, ready: !!key && got.key === key && !got.error, error: got.key === key ? got.error : "", retry: () => setAgain((n) => n + 1) };
}

import "server-only";
import { db } from "./db";
import { chargedKm, inBounds, lineKm, type Spot } from "./places";

/**
 * Place search and road distances. Both default to free public services built on OpenStreetMap, which are meant for light use.
 * For a busy site, point these at a paid or self-hosted copy: Photon for places, OSRM for routes.
 */
const PLACES = () => (process.env.PLACES_URL || "https://photon.komoot.io").replace(/\/$/, "");
const ROUTES = () => (process.env.ROUTING_URL || "https://router.project-osrm.org").replace(/\/$/, "");

async function ask<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(6000), headers: { "User-Agent": "hearse-booking-site" }, cache: "no-store" });
    return r.ok ? ((await r.json()) as T) : null;
  } catch { return null; }
}

type Found = { features: { properties: Record<string, string | undefined>; geometry: { coordinates: [number, number] } }[] };
function label(p: Record<string, string | undefined>) {
  const parts = [p.name ?? [p.housenumber, p.street].filter(Boolean).join(" "), p.name ? p.street : undefined, p.district, p.city ?? p.county, p.state?.replace(/ Region$/, "")];
  return [...new Set(parts.map((x) => x?.trim()).filter(Boolean))].slice(0, 4).join(", ").slice(0, 160);
}

/** Our own places first, so a family always finds something even if the search service is down */
export async function searchPlaces(q: string): Promise<Spot[]> {
  const pick = { select: { name: true, lat: true, lng: true }, take: 6 } as const;
  if (q.length < 2) return db.place.findMany({ where: { kind: "POPULAR" }, orderBy: { name: "asc" }, ...pick });
  const [own, far] = await Promise.all([
    db.place.findMany({ where: { name: { contains: q, mode: "insensitive" } }, orderBy: [{ kind: "asc" }, { name: "asc" }], ...pick, take: 3 }),
    ask<Found>(`${PLACES()}/api/?${new URLSearchParams({ q, limit: "8", lang: "en", bbox: "-3.4,4.5,1.35,11.3" })}`),
  ]);
  const seen = new Set(own.map((o) => o.name.toLowerCase()));
  const more = (far?.features ?? []).filter((f) => f.properties.countrycode === "GH")
    .map((f) => ({ name: label(f.properties), lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] }))
    .filter((s) => s.name && inBounds(s) && !seen.has(s.name.toLowerCase()) && seen.add(s.name.toLowerCase()));
  return [...own, ...more].slice(0, 7);
}

/** A name for a pin or for where someone is standing. Null when it is outside Ghana. */
export async function nameOf(at: { lat: number; lng: number }): Promise<Spot | null> {
  if (!inBounds(at)) return null;
  const r = await ask<Found>(`${PLACES()}/reverse?${new URLSearchParams({ lat: String(at.lat), lon: String(at.lng), lang: "en" })}`);
  const p = r?.features[0]?.properties;
  if (p && p.countrycode !== "GH") return null;
  const name = p && label(p);
  if (name) return { name, ...at };
  const near = (await db.place.findMany({ where: { kind: "TOWN" } })).map((t) => ({ t, km: lineKm(t, at) })).sort((a, b) => a.km - b.km)[0];
  return { name: near && near.km < 60 ? `Pinned place near ${near.t.name}` : "Pinned place", ...at };
}

type Path = [lng: number, lat: number][];
type Road = { km: number; path: Path; estimated: boolean };
type Osrm = { code: string; routes: { distance: number; geometry: { coordinates: Path } }[]; waypoints: { distance: number }[] };

/** Road km through these points. Remembered once found; a straight-line guess is never remembered. */
async function road(points: { lat: number; lng: number }[], savedOnly = false): Promise<Road | null> {
  const at = points.map((p) => [p.lng.toFixed(4), p.lat.toFixed(4)].join(","));
  const key = at.join(";");
  const known = await db.route.findUnique({ where: { key } });
  if (known) return { km: known.km, path: known.path as Path, estimated: false };
  if (savedOnly) return null;
  const r = new Set(at).size > 1 ? await ask<Osrm>(`${ROUTES()}/route/v1/driving/${key}?overview=simplified&geometries=geojson`) : null;
  const best = r?.code === "Ok" && r.waypoints.every((w) => w.distance < 5000) ? r.routes[0] : undefined;
  if (best) {
    const found = { km: best.distance / 1000, path: best.geometry.coordinates };
    await db.route.createMany({ data: [{ key, ...found }], skipDuplicates: true });
    return { ...found, estimated: false };
  }
  const line = points.slice(1).reduce((n, p, i) => n + lineKm(points[i]!, p), 0);
  return { km: line * 1.3, path: points.map((p) => [p.lng, p.lat]), estimated: new Set(at).size > 1 };
}

type TripSettings = { tripMode: string; minKm: number; roundKm: number; baseLat: number | null; baseLng: number | null };
export type Trip = { km: number; path: Path; estimated: boolean };

/** The one place a journey's charged distance is worked out: shown to the family, and repeated when they book */
export const tripFor = async (s: TripSettings, from: Spot, to: Spot): Promise<Trip> => (await measure(s, from, to, false))!;
/** Only if it is already known, so a page never waits for the map service */
export const savedTrip = (s: TripSettings, from: Spot, to: Spot) => measure(s, from, to, true);
async function measure(s: TripSettings, from: Spot, to: Spot, saved: boolean): Promise<Trip | null> {
  const base = s.baseLat !== null && s.baseLng !== null ? { lat: s.baseLat, lng: s.baseLng } : null;
  const direct = await road([from, to], saved);
  const whole = s.tripMode === "FROM_BASE" && base ? await road([base, from, to, base], saved) : s.tripMode === "RETURN" ? await road([from, to, from], saved) : direct;
  if (!direct || !whole) return null;
  return { km: chargedKm(whole.km, s), path: direct.path, estimated: whole.estimated };
}

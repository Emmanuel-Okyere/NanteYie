/** A chosen point on the map */
export type Spot = { name: string; lat: number; lng: number };
export type Town = Spot & { kind: string };
export type TripMode = keyof typeof TRIP_MODES;
export const TRIP_MODES = {
  ONE_WAY: "From the pickup place to the final place",
  RETURN: "There and back to the pickup place",
  FROM_BASE: "From our base, through the whole journey, and back to base",
} as const;

/** Ghana with a little room around it */
export const BOUNDS = { south: 4.5, west: -3.4, north: 11.3, east: 1.35 };
export const inBounds = (p: { lat: number; lng: number }) => p.lat >= BOUNDS.south && p.lat <= BOUNDS.north && p.lng >= BOUNDS.west && p.lng <= BOUNDS.east;

/** "Korle Bu Teaching Hospital, Accra" is shown as "Korle Bu Teaching Hospital" where space is short */
export const shortName = (name: string) => name.split(",")[0]!.trim();
export const fullPlace = (town: string, detail: string) => [town, detail].filter(Boolean).join(". ");

/** Straight-line km */
export function lineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** The distance that is charged, from the distance that is driven */
export const chargedKm = (km: number, s: { minKm: number; roundKm: number }) => Math.max(s.minKm, Math.round(km / s.roundKm) * s.roundKm);

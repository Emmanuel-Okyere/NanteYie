import "server-only";
import { z } from "zod";
import { nameOf, searchPlaces, tripFor } from "./maps";
import { inBounds } from "./places";
import { tooMany } from "./rate";
import { getSettings } from "./settings";

// POST, so that where a family is never ends up in an address or a server log
const Ask = z.union([z.object({ q: z.string().trim().max(100) }), z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) })]);

export async function placesRoute(req: Request) {
  const p = Ask.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "Type a place to look for." }, { status: 400 });
  if (await tooMany("places", 240, 10)) return Response.json({ error: "Too many searches. Please wait a few minutes." }, { status: 429 });
  if ("q" in p.data) return Response.json({ places: await searchPlaces(p.data.q) });
  const place = await nameOf(p.data);
  return place ? Response.json({ place }) : Response.json({ error: "That place is outside Ghana. Please choose one inside Ghana." }, { status: 422 });
}

const Point = z.object({ lat: z.number(), lng: z.number() }).refine(inBounds).transform((p) => ({ ...p, name: "" }));
const Journey = z.object({ from: Point, to: Point });

export async function tripRoute(req: Request) {
  const p = Journey.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "Choose two places in Ghana." }, { status: 400 });
  if (await tooMany("route", 120, 10)) return Response.json({ error: "Too many journeys at once. Please wait a few minutes." }, { status: 429 });
  return Response.json(await tripFor(await getSettings(), p.data.from, p.data.to));
}

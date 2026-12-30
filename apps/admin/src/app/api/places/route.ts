import { getUser } from "@hearse/core/lib/auth";
import { placesRoute } from "@hearse/core/lib/map-routes";

export async function POST(req: Request) {
  return (await getUser()) ? placesRoute(req) : Response.json({ error: "Please sign in again." }, { status: 401 });
}

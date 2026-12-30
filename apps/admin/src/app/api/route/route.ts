import { getUser } from "@hearse/core/lib/auth";
import { tripRoute } from "@hearse/core/lib/map-routes";

export async function POST(req: Request) {
  return (await getUser()) ? tripRoute(req) : Response.json({ error: "Please sign in again." }, { status: 401 });
}

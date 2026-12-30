import { NextResponse } from "next/server";
import { getUser } from "@hearse/core/lib/auth";

/** GET with Authorization: Bearer <accessToken> */
export async function GET() {
  const u = await getUser();
  if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: { "WWW-Authenticate": 'Bearer error="invalid_token"' } });
  return NextResponse.json({ id: u.id, name: u.name, phone: u.phone, email: u.email, role: u.role });
}

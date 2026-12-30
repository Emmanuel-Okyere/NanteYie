import { NextResponse } from "next/server";
import { checkLogin } from "@hearse/core/lib/auth";
import { tooMany } from "@hearse/core/lib/rate";
import { issueTokens } from "@hearse/core/lib/tokens";
import { meta, readJson, tokenResponse } from "../_shared";

/** POST { login, password } (login = phone or email) -> { tokenType: "Bearer", accessToken, refreshToken, … } */
export async function POST(req: Request) {
  const body = await readJson(req);
  const login = String(body.login ?? "").slice(0, 200);
  if ((await tooMany("login", 20, 15)) || (await tooMany("login-id", 10, 15, login.trim().toLowerCase()))) return NextResponse.json({ error: "too_many_attempts" }, { status: 429 });
  const u = await checkLogin(login, String(body.password ?? ""));
  if (!u) return NextResponse.json({ error: "invalid_credentials" }, { status: 401 });
  return tokenResponse(await issueTokens(u.id, meta(req)), { user: { id: u.id, name: u.name, phone: u.phone, email: u.email, role: u.role } });
}

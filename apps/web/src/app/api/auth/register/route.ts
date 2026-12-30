import { NextResponse } from "next/server";
import { createUser, Register } from "@hearse/core/lib/accounts";
import { tooMany } from "@hearse/core/lib/rate";
import { issueTokens } from "@hearse/core/lib/tokens";
import { meta, readJson, tokenResponse } from "../_shared";

/** POST { name, phone, email?, password } -> a customer account, signed in */
export async function POST(req: Request) {
  const p = Register.safeParse(await readJson(req));
  if (!p.success) return NextResponse.json({ error: "invalid", message: p.error.issues[0]!.message }, { status: 400 });
  if (await tooMany("register", 10, 60)) return NextResponse.json({ error: "too_many_attempts" }, { status: 429 });
  const r = await createUser(p.data);
  if (!r.user) return NextResponse.json({ error: "account_exists", message: r.error }, { status: 409 });
  const u = r.user;
  return tokenResponse(await issueTokens(u.id, meta(req)), { user: { id: u.id, name: u.name, phone: u.phone, email: u.email, role: u.role } });
}

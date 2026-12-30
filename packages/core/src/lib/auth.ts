import "server-only";
import { cache } from "react";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { HOME, IS_ADMIN } from "./app";
import { db } from "./db";
import { toE164 } from "./phone";
import { ACCESS_COOKIE, REFRESH_COOKIE, bearer, cookieOptions, verifyAccessToken } from "./session";
import { issueTokens, isSessionActive, revokeByRefreshToken } from "./tokens";

/** The signed-in person, from `Authorization: Bearer <token>` (apps) or the httpOnly cookie (browsers) */
export const getUser = cache(async () => {
  const token = bearer((await headers()).get("authorization")) ?? (await cookies()).get(ACCESS_COOKIE)?.value;
  const claims = await verifyAccessToken(token);
  // signing out ends the session at once, even while the token is still in date
  if (!claims || !(await isSessionActive(claims.sessionId))) return null;
  const u = await db.user.findUnique({ where: { id: claims.userId }, omit: { passwordHash: true } });
  if (IS_ADMIN && u?.role === "CUSTOMER") return null;
  return u?.isActive ? { ...u, sessionId: claims.sessionId, isStaff: u.role !== "CUSTOMER", isOwner: u.role === "OWNER" } : null;
});

/** A same-site path we can safely send someone back to after sign-in */
export function safeNext(path: unknown) {
  return typeof path === "string" && /^\/(?![/\\])[^\\\s]*$/.test(path) && !/^\/(login|register|setup|forgot|reset)\b/.test(path) ? path : null;
}

export async function requireUser() {
  const u = await getUser();
  if (u) return u;
  const back = safeNext((await headers()).get("x-return-to"));
  redirect(back ? `/login?next=${encodeURIComponent(back)}` : "/login");
}
export async function requireStaff() {
  const u = await requireUser();
  if (!IS_ADMIN || !u.isStaff) redirect(IS_ADMIN ? "/login" : HOME);
  return u;
}
export async function requireOwner() {
  const u = await requireStaff();
  if (!u.isOwner) redirect(HOME);
  return u;
}

/** Starts a browser session: both tokens go into httpOnly cookies */
export async function startSession(userId: string) {
  const h = await headers(), jar = await cookies();
  const pair = await issueTokens(userId, { userAgent: h.get("user-agent"), ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() });
  jar.set(ACCESS_COOKIE, pair.accessToken, cookieOptions(pair.accessTokenExpiresIn));
  jar.set(REFRESH_COOKIE, pair.refreshToken!, cookieOptions(pair.refreshTokenExpiresIn));
}
export async function endSession() {
  const jar = await cookies();
  await revokeByRefreshToken(jar.get(REFRESH_COOKIE)?.value);
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
}

export const hashPassword = (p: string) => bcrypt.hash(p, 11);
const DUMMY = bcrypt.hashSync("nobody", 11);

/** People sign in with their phone number or email */
export async function findByLogin(id: string) {
  const email = id.trim().toLowerCase();
  const phone = email.includes("@") ? null : toE164(id);
  return email.includes("@") ? db.user.findUnique({ where: { email } }) : phone ? db.user.findUnique({ where: { phone } }) : null;
}
export async function checkLogin(id: string, password: string) {
  const u = await findByLogin(id);
  // compare either way, so timing doesn't reveal who has an account
  const ok = await bcrypt.compare(password, u?.passwordHash ?? DUMMY);
  return ok && u?.isActive ? u : null;
}

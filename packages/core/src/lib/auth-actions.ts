"use server";
/** Signing in and out, for both apps. Making accounts is not here: the admin must never offer it to strangers. */
import bcrypt from "bcryptjs";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Result } from "../components/ActionForm";
import { Password, Person, taken } from "./accounts";
import { checkLogin, endSession, findByLogin, hashPassword, requireUser, safeNext, startSession } from "./auth";
import { HOME, IS_ADMIN } from "./app";
import { db } from "./db";
import { tooMany } from "./rate";
import { resetUser, sendReset } from "./reset";
import { revokeAllForUser } from "./tokens";

export async function login(_: Result, fd: FormData): Promise<Result> {
  const id = String(fd.get("login") ?? "").slice(0, 200);
  if ((await tooMany("login", 20, 15)) || (await tooMany("login-id", 10, 15, id.trim().toLowerCase()))) return { error: "Too many tries. Please wait 15 minutes." };
  const u = await checkLogin(id, String(fd.get("password") ?? ""));
  // the same answer for families, so the admin never says who has an account
  if (!u || (IS_ADMIN && u.role === "CUSTOMER")) return { error: "That phone number or email and password don't match." };
  await startSession(u.id);
  redirect(safeNext(fd.get("next")) ?? HOME);
}

export async function logout() {
  await endSession();
  redirect(IS_ADMIN ? "/login" : "/");
}

/** The answer is the same whether or not the account exists */
export async function forgot(_: Result, fd: FormData): Promise<Result> {
  const id = String(fd.get("login") ?? "").slice(0, 200);
  if ((await tooMany("forgot", 10, 60)) || (await tooMany("forgot-id", 3, 60, id.trim().toLowerCase()))) return { error: "Too many tries. Please wait an hour." };
  after(async () => {
    const u = await findByLogin(id);
    if (u?.isActive && !(IS_ADMIN && u.role === "CUSTOMER")) await sendReset(u).catch((e) => console.error("[reset]", e));
  });
  return { ok: "If that account exists, we have sent it a link to choose a new password." };
}

export async function reset(token: string, _: Result, fd: FormData): Promise<Result> {
  const u = await resetUser(token);
  if (!u) return { error: "This link has expired or was already used. Ask for a new one." };
  const p = Password.safeParse(fd.get("password"));
  if (!p.success) return { error: p.error.issues[0]!.message };
  const done = await db.user.updateMany({ where: { id: u.id, passwordHash: u.passwordHash }, data: { passwordHash: await hashPassword(p.data) } });
  if (!done.count) return { error: "This link was already used. Ask for a new one." };
  await revokeAllForUser(u.id, "password reset");
  await startSession(u.id);
  redirect(HOME);
}

export async function saveProfile(_: Result, fd: FormData): Promise<Result> {
  const me = await requireUser();
  const p = Person.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0]!.message };
  try { await db.user.update({ where: { id: me.id }, data: p.data }); } catch (e) { if (taken(e)) return { error: "Another account uses that phone number or email." }; throw e; }
  revalidatePath("/account");
  return { ok: "Saved." };
}

export async function changePassword(_: Result, fd: FormData): Promise<Result> {
  const me = await requireUser();
  if (await tooMany("password", 10, 15, me.id)) return { error: "Too many tries. Please wait 15 minutes." };
  const { passwordHash } = await db.user.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await bcrypt.compare(String(fd.get("current") ?? ""), passwordHash))) return { error: "Your current password isn't right." };
  const p = Password.safeParse(fd.get("password"));
  if (!p.success) return { error: p.error.issues[0]!.message };
  await db.user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(p.data) } });
  await revokeAllForUser(me.id, "password changed", me.sessionId);
  return { ok: "Password changed. Other devices were signed out." };
}


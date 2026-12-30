"use server";
import crypto from "crypto";
import { redirect } from "next/navigation";
import type { Result } from "@hearse/core/components/ActionForm";
import { createUser, Register } from "@hearse/core/lib/accounts";
import { startSession } from "@hearse/core/lib/auth";
import { db } from "@hearse/core/lib/db";
import { tooMany } from "@hearse/core/lib/rate";

/** First run: makes the first owner. On a live site it needs SETUP_CODE, so a stranger can't get there first. */
export async function setup(_: Result, fd: FormData): Promise<Result> {
  if (await db.user.count({ where: { role: "OWNER" } })) redirect("/login");
  if (await tooMany("setup", 10, 60)) return { error: "Too many tries. Please wait an hour." };
  if (process.env.NODE_ENV === "production") {
    const h = (v: string) => crypto.createHash("sha256").update(v).digest();
    if (!process.env.SETUP_CODE || !crypto.timingSafeEqual(h(process.env.SETUP_CODE), h(String(fd.get("code") ?? "")))) return { error: "That setup code isn't right. It is the SETUP_CODE in your site's settings." };
  }
  const p = Register.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0]!.message };
  const r = await createUser(p.data, "OWNER");
  if (!r.user) return { error: r.error };
  await startSession(r.user.id);
  redirect("/settings");
}

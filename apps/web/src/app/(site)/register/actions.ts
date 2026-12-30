"use server";
import { redirect } from "next/navigation";
import type { Result } from "@hearse/core/components/ActionForm";
import { createUser, Register } from "@hearse/core/lib/accounts";
import { safeNext, startSession } from "@hearse/core/lib/auth";
import { tooMany } from "@hearse/core/lib/rate";

export async function register(_: Result, fd: FormData): Promise<Result> {
  const p = Register.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0]!.message };
  if (await tooMany("register", 10, 60)) return { error: "Too many accounts were made from here. Please wait an hour." };
  const r = await createUser(p.data);
  if (!r.user) return { error: r.error };
  await startSession(r.user.id);
  redirect(safeNext(fd.get("next")) ?? "/account");
}

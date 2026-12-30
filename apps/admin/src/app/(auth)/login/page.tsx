import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm } from "@hearse/core/components/ActionForm";
import { Field } from "@hearse/core/components/ui";
import { getUser, safeNext } from "@hearse/core/lib/auth";
import { login } from "@hearse/core/lib/auth-actions";
import { db } from "@hearse/core/lib/db";
import { AuthCard } from "@/components/AuthCard";

export const metadata = { title: "Sign in" };
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getUser()) redirect(next ?? "/");
  if (!(await db.user.count({ where: { role: "OWNER" } }))) redirect("/setup"); // first run
  return (
    <AuthCard title="Sign in" note="New staff accounts are made by the owner, under Staff.">
      <ActionForm action={login} submit="Sign in" submitClass="btn-primary w-full">
        <input type="hidden" name="next" value={next ?? ""} />
        <Field label="Phone or email"><input name="login" className="input" required autoComplete="username" /></Field>
        <Field label="Password"><input name="password" type="password" className="input" required autoComplete="current-password" /></Field>
        <p className="text-sm"><Link className="link" href="/forgot">Forgot your password?</Link></p>
      </ActionForm>
    </AuthCard>
  );
}

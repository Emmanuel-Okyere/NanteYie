import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm } from "@hearse/core/components/ActionForm";
import { AuthCard } from "@/components/AuthCard";
import { Field } from "@hearse/core/components/ui";
import { getUser, safeNext } from "@hearse/core/lib/auth";
import { login } from "@hearse/core/lib/auth-actions";

export const metadata = { title: "Sign in" };
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next), u = await getUser();
  if (u) redirect(next ?? "/account");
  return (
    <AuthCard title="Sign in" note={<>New here? <Link className="link" href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Create an account</Link></>}>
      {next?.startsWith("/book") && <p className="mb-5 text-soft">Sign in to finish your booking. What you filled in is kept.</p>}
      <ActionForm action={login} submit="Sign in" submitClass="btn-primary w-full">
        <input type="hidden" name="next" value={next ?? ""} />
        <Field label="Phone or email"><input name="login" className="input" required autoComplete="username" /></Field>
        <Field label="Password"><input name="password" type="password" className="input" required autoComplete="current-password" /></Field>
        <p className="text-sm"><Link className="link" href="/forgot">Forgot your password?</Link></p>
      </ActionForm>
    </AuthCard>
  );
}

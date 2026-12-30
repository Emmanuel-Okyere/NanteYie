import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm } from "@hearse/core/components/ActionForm";
import { AuthCard } from "@/components/AuthCard";
import { RegisterFields } from "@hearse/core/components/RegisterFields";
import { getUser, safeNext } from "@hearse/core/lib/auth";
import { register } from "./actions";

export const metadata = { title: "Create an account" };
export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getUser()) redirect(next ?? "/account");
  return (
    <AuthCard title="Create an account" note={<>Have an account? <Link className="link" href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Sign in</Link></>}>
      {next?.startsWith("/book") && <p className="mb-5 text-soft">Create an account to finish your booking. What you filled in is kept.</p>}
      <ActionForm action={register} submit="Create account" submitClass="btn-primary w-full"><input type="hidden" name="next" value={next ?? ""} /><RegisterFields /></ActionForm>
    </AuthCard>
  );
}

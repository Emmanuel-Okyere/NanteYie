import { ActionForm } from "@hearse/core/components/ActionForm";
import { AuthCard } from "@/components/AuthCard";
import { Field } from "@hearse/core/components/ui";
import { reset } from "@hearse/core/lib/auth-actions";

export const metadata = { title: "Choose a new password", robots: { index: false } };
export default async function Reset({ params }: { params: Promise<{ token: string }> }) {
  return <AuthCard title="Choose a new password"><ActionForm action={reset.bind(null, (await params).token)} submit="Save password" submitClass="btn-primary w-full"><Field label="New password" hint="At least 8 characters."><input name="password" type="password" className="input" required minLength={8} maxLength={72} autoComplete="new-password" /></Field></ActionForm></AuthCard>;
}

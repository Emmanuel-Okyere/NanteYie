import { ActionForm } from "@hearse/core/components/ActionForm";
import { AuthCard } from "@/components/AuthCard";
import { Field } from "@hearse/core/components/ui";
import { forgot } from "@hearse/core/lib/auth-actions";

export const metadata = { title: "Forgot password" };
export default function Forgot() {
  return <AuthCard title="Forgot your password?"><ActionForm action={forgot} submit="Send me a link" submitClass="btn-primary w-full"><Field label="Phone or email"><input name="login" className="input" required autoComplete="username" /></Field></ActionForm></AuthCard>;
}

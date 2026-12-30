import { redirect } from "next/navigation";
import { ActionForm } from "@hearse/core/components/ActionForm";
import { AuthCard } from "@/components/AuthCard";
import { RegisterFields } from "@hearse/core/components/RegisterFields";
import { Field } from "@hearse/core/components/ui";
import { db } from "@hearse/core/lib/db";
import { setup } from "./actions";

export const metadata = { title: "Set up", robots: { index: false } };
export default async function Setup() {
  if (await db.user.count({ where: { role: "OWNER" } })) redirect("/login");
  return (
    <AuthCard title="Create the owner's account">
      <ActionForm action={setup} submit="Create account" submitClass="btn-primary w-full">
        {process.env.NODE_ENV === "production" && <Field label="Setup code"><input name="code" type="password" className="input" required autoComplete="off" /></Field>}
        <RegisterFields />
      </ActionForm>
    </AuthCard>
  );
}

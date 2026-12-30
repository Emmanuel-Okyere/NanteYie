import { ActionForm } from "@hearse/core/components/ActionForm";
import { Field } from "@hearse/core/components/ui";
import { requireStaff } from "@hearse/core/lib/auth";
import { changePassword, saveProfile } from "@hearse/core/lib/auth-actions";
import { displayPhone } from "@hearse/core/lib/phone";

export default async function Account() {
  const u = await requireStaff();
  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-3xl">Your account</h1>
      <div className="mt-6 grid items-start gap-6 md:grid-cols-2">
        <section className="panel p-5"><h2 className="mb-4 text-lg font-semibold">Your details</h2><ActionForm action={saveProfile} submit="Save details" submitClass="btn-line">
          <Field label="Full name"><input name="name" className="input" required defaultValue={u.name} autoComplete="name" /></Field>
          <Field label="Phone"><input name="phone" type="tel" className="input" required defaultValue={displayPhone(u.phone)} autoComplete="tel" /></Field>
          <Field label="Email (optional)"><input name="email" type="email" className="input" defaultValue={u.email ?? ""} autoComplete="email" /></Field>
        </ActionForm></section>
        <section className="panel p-5"><h2 className="mb-4 text-lg font-semibold">Password</h2><ActionForm action={changePassword} submit="Change password" submitClass="btn-line">
          <Field label="Current password"><input name="current" type="password" className="input" required autoComplete="current-password" /></Field>
          <Field label="New password" hint="At least 8 characters."><input name="password" type="password" className="input" required minLength={8} maxLength={72} autoComplete="new-password" /></Field>
        </ActionForm></section>
      </div>
    </div>
  );
}

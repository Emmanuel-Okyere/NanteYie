import { Field } from "./ui";
export function RegisterFields() {
  return (
    <>
      <Field label="Full name"><input name="name" className="input" required maxLength={120} autoComplete="name" /></Field>
      <Field label="Phone"><input name="phone" type="tel" className="input" required autoComplete="tel" placeholder="024 123 4567" /></Field>
      <Field label="Email (optional)"><input name="email" type="email" className="input" autoComplete="email" /></Field>
      <Field label="Password" hint="At least 8 characters."><input name="password" type="password" className="input" required minLength={8} maxLength={72} autoComplete="new-password" /></Field>
    </>
  );
}

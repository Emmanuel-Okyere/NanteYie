import { Field } from "@hearse/core/components/ui";

export function SearchBar({ v = {}, first, last, maxDays }: { v?: { date?: string; days?: string }; first: string; last: string; maxDays: number }) {
  return (
    <form action="/hearses" className="panel grid gap-4 p-5 text-ink shadow-[0_18px_50px_-24px_rgba(23,22,26,.5)] sm:grid-cols-[1fr_9rem_auto] sm:items-end">
      <Field label="Date"><input type="date" name="date" className="input" required min={first} max={last} defaultValue={v.date} /></Field>
      <Field label="Days"><select name="days" className="input" defaultValue={v.days ?? "1"}>{Array.from({ length: maxDays }, (_, i) => <option key={i}>{i + 1}</option>)}</select></Field>
      <button className="btn-primary">See free hearses</button>
    </form>
  );
}

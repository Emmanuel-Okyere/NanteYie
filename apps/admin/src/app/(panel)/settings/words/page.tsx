import { ActionForm } from "@hearse/core/components/ActionForm";
import { FaqFields } from "@/components/FaqFields";
import { SettingsHead } from "@/components/SettingsHead";
import { Field } from "@hearse/core/components/ui";
import { requireOwner } from "@hearse/core/lib/auth";
import { db } from "@hearse/core/lib/db";
import { paystackOn } from "@hearse/core/lib/paystack";
import { getSettings } from "@hearse/core/lib/settings";
import { SECTIONS, standard, WORDS, type Content, type SectionKey, type WordKey } from "@hearse/core/lib/wording";
import { saveWords } from "../../actions";

export default async function Words() {
  await requireOwner();
  const [s, n] = await Promise.all([getSettings(), db.hearse.count({ where: { published: true } })]);
  const mine = (s.content ?? {}) as Content, std = standard({ one: n === 1, online: paystackOn() });
  return (
    <div className="max-w-3xl">
      <SettingsHead at="/settings/words" />
      <ActionForm action={saveWords} submit="Save words" className="space-y-6">
        <section className="panel space-y-4 p-5">
          <h2 className="text-lg font-semibold">Titles and paragraphs</h2>
          <p className="text-soft">Clear a box to bring back the standard words. Write {"{deposit}"} where you want the current deposit, such as {s.depositPct}%.</p>
          {(Object.entries(WORDS) as [WordKey, string][]).map(([k, label]) => (
            <Field key={k} label={label}>{/Text$/.test(k)
              ? <textarea name={k} rows={3} className="input" maxLength={600} defaultValue={mine.words?.[k] ?? std.words[k]} />
              : <input name={k} className="input" maxLength={120} defaultValue={mine.words?.[k] ?? std.words[k]} />}</Field>
          ))}
        </section>
        <section className="panel space-y-4 p-5"><h2 className="text-lg font-semibold">Questions and answers</h2><FaqFields initial={mine.faqs ?? std.faqs} /></section>
        <section className="panel p-5"><h2 className="mb-3 text-lg font-semibold">Show on the home page</h2>
          {(Object.entries(SECTIONS) as [SectionKey, string][]).map(([k, label]) => <label key={k} className="flex min-h-11 items-center gap-3"><input type="checkbox" name={`show-${k}`} defaultChecked={!mine.off?.includes(k)} className="size-5 accent-ox" />{label}</label>)}
        </section>
      </ActionForm>
    </div>
  );
}

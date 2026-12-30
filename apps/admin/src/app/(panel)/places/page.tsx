import { ActionForm } from "@hearse/core/components/ActionForm";
import { LocationInput } from "@hearse/core/components/LocationField";
import { Field } from "@hearse/core/components/ui";
import { requireOwner } from "@hearse/core/lib/auth";
import { db } from "@hearse/core/lib/db";
import { removePlace, savePlace } from "../actions";

export default async function Places() {
  await requireOwner();
  const all = await db.place.findMany({ orderBy: { name: "asc" } });
  const list = (title: string, kind: string, empty: string) => {
    const rows = all.filter((p) => p.kind === kind);
    return (
      <section className="panel p-5"><h2 className="mb-2 text-lg font-semibold">{title}</h2>
        {rows.length ? <ul className="divide-y divide-line">{rows.map((p) => <li key={p.id} className="flex items-center justify-between gap-4 py-2"><span className="min-w-0 break-words">{p.name}</span><ActionForm action={removePlace.bind(null, p.id)} submit={<>Remove<span className="sr-only"> {p.name}</span></>} submitClass="btn-small" className="shrink-0" confirm={`Remove ${p.name} from the list? Families can still find it by searching.`} /></li>)}</ul> : <p className="text-soft">{empty}</p>}
      </section>
    );
  };
  return (
    <div className="max-w-5xl">
      <h1 className="font-display text-3xl">Places</h1>
      <p className="mt-2 max-w-2xl text-soft">Families can search for anywhere in Ghana. Places here come first in their results, which helps with mortuaries and small towns the map doesn&apos;t know well.</p>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_1.3fr]">
        <ActionForm key={all.length} action={savePlace} submit="Add place" className="panel space-y-4 p-5">
          <h2 className="text-lg font-semibold">Add a place</h2>
          <LocationInput label="Find it" name="at" initial={null} required />
          <Field label="Name families will see" hint="Leave empty to use the name from the map."><input name="name" className="input" maxLength={100} /></Field>
          <Field label="Show it as"><select name="kind" className="input"><option value="POPULAR">Suggestion, before anyone types</option><option value="TOWN">Town, a dot on the home page map</option></select></Field>
        </ActionForm>
        <div className="space-y-6">{list("Suggestions", "POPULAR", "None yet. Add the mortuaries and churches you serve most.")}{list("Towns on the map", "TOWN", "None.")}</div>
      </div>
    </div>
  );
}

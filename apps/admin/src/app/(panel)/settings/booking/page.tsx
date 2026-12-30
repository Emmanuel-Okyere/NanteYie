import { ActionForm } from "@hearse/core/components/ActionForm";
import { LocationInput } from "@hearse/core/components/LocationField";
import { SettingsHead } from "@/components/SettingsHead";
import { Field } from "@hearse/core/components/ui";
import { requireOwner } from "@hearse/core/lib/auth";
import { TRIP_MODES } from "@hearse/core/lib/places";
import { getSettings } from "@hearse/core/lib/settings";
import type { Content } from "@hearse/core/lib/wording";
import { saveRules } from "../../actions";

export default async function BookingRules() {
  await requireOwner();
  const s = await getSettings(), c = (s.content ?? {}) as Content;
  const num = (name: "depositPct" | "minKm" | "roundKm" | "maxDays" | "minNoticeDays" | "maxAheadDays" | "holdMinutes" | "holdHours", label: string, min: number, max: number, hint?: string) =>
    <Field label={label} hint={hint}><input name={name} type="number" min={min} max={max} className="input" required defaultValue={s[name]} /></Field>;
  const box = (title: string, body: React.ReactNode) => <section className="panel space-y-4 p-5"><h2 className="text-lg font-semibold">{title}</h2>{body}</section>;
  return (
    <div className="max-w-3xl">
      <SettingsHead at="/settings/booking" />
      <ActionForm action={saveRules} submit="Save rules" className="space-y-6">
        {box("Distance", <>
          <p className="text-soft">The price per day, the distance included and the price per extra km are set on each hearse.</p>
          <Field label="Which distance do families pay for?"><select name="tripMode" className="input" defaultValue={s.tripMode}>{Object.entries(TRIP_MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <LocationInput label="Where the hearse is kept (your base)" name="base" clearable initial={s.baseName && s.baseLat !== null && s.baseLng !== null ? { name: s.baseName, lat: s.baseLat, lng: s.baseLng } : null} />
          <div className="grid gap-4 sm:grid-cols-2">
            {num("minKm", "Shortest distance counted (km)", 0, 500, "Shorter journeys count as this many km.")}
            {num("roundKm", "Round distances to the nearest (km)", 1, 50)}
          </div>
        </>)}
        {box("Dates and payment", <div className="grid gap-4 sm:grid-cols-2">
          {num("depositPct", "Deposit (% of the total)", 1, 100)}
          {num("maxDays", "Longest booking (days)", 1, 60)}
          {num("minNoticeDays", "Notice you need (days)", 0, 60, "0 lets families book for today.")}
          {num("maxAheadDays", "How far ahead families can book (days)", 1, 1095)}
          {num("holdMinutes", "Hold an unpaid date for (minutes)", 15, 1440, "Used when online payment is on.")}
          {num("holdHours", "Hold a request for (hours)", 1, 336, "Used when online payment is off.")}
          <Field label="Usual pickup time"><input name="time" type="time" className="input" required defaultValue={c.time ?? "08:00"} /></Field>
        </div>)}
        {box("Example journey on the home page", <>
          <p className="text-soft">Shown on the map until a family sets their own. Leave empty for Accra to Kumasi.</p>
          <LocationInput label="From" name="from" clearable initial={c.start?.from ?? null} />
          <LocationInput label="To" name="to" clearable initial={c.start?.to ?? null} />
        </>)}
      </ActionForm>
    </div>
  );
}

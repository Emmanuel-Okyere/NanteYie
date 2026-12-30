import { ActionForm } from "@hearse/core/components/ActionForm";
import { FilePicker } from "@hearse/core/components/FilePicker";
import { Field } from "@hearse/core/components/ui";
import { SettingsHead } from "@/components/SettingsHead";
import { requireOwner } from "@hearse/core/lib/auth";
import { mailEnabled } from "@hearse/core/lib/mail";
import { paystackOn } from "@hearse/core/lib/paystack";
import { displayPhone } from "@hearse/core/lib/phone";
import { getSettings } from "@hearse/core/lib/settings";
import { smsEnabled } from "@hearse/core/lib/sms";
import { storageProvider } from "@hearse/core/lib/storage";
import { saveSettings } from "../actions";

export default async function Settings() {
  await requireOwner();
  const s = await getSettings();
  const cloud = !!(process.env.CLOUDINARY_URL || process.env.CLOUDINARY_CLOUD_NAME);
  const state: [string, string][] = [
    ["Online payment", !paystackOn() ? "Off. Bookings arrive as requests" : process.env.PAYSTACK_SECRET_KEY!.startsWith("sk_live") ? "Live" : "Test mode"],
    ["Photos", cloud ? "Cloudinary" : storageProvider() === "vercel" ? "Vercel Blob" : "Database"],
    ["PDFs", storageProvider() === "vercel" ? "Vercel Blob" : "Database"],
    ["Email", mailEnabled() ? "On" : "Not set up"], ["Texts", smsEnabled() ? "On" : "Not set up"],
    ["Maps", process.env.ROUTING_URL || process.env.PLACES_URL ? "Your own service" : "Free OpenStreetMap"],
  ];
  return (
    <div className="max-w-5xl"><SettingsHead at="/settings" />
      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <ActionForm action={saveSettings} submit="Save settings" className="panel space-y-4 p-5">
          <Field label="Business name"><input name="name" className="input" required defaultValue={s.name} /></Field>
          <Field label="Short line under the name"><input name="tagline" className="input" defaultValue={s.tagline} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone"><input name="phone" type="tel" className="input" defaultValue={displayPhone(s.phone)} /></Field>
            <Field label="WhatsApp"><input name="whatsapp" type="tel" className="input" defaultValue={displayPhone(s.whatsapp)} /></Field>
            <Field label="Email" hint="New bookings are also sent here."><input name="email" type="email" className="input" defaultValue={s.email ?? ""} /></Field>
          </div>
          <Field label="Office address"><textarea name="address" rows={2} className="input" defaultValue={s.address ?? ""} /></Field>
          <div><span className="label">Logo</span>{s.logoKey && <img src={`/api/files/${s.logoKey}`} alt="Current logo" className="mb-3 h-14 rounded bg-night p-2" />}<FilePicker name="logo" /></div>
        </ActionForm>
        <section className="panel p-5"><h2 className="mb-3 text-lg font-semibold">Connected</h2><dl className="divide-y divide-line text-[15px]">{state.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2.5"><dt className="text-soft">{k}</dt><dd className="text-right">{v}</dd></div>)}</dl><p className="mt-3 text-sm text-soft">These are set in the site's environment settings.</p></section>
      </div>
    </div>
  );
}

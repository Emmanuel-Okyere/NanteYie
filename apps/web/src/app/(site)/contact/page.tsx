import { getSettings } from "@hearse/core/lib/settings";
import { displayPhone } from "@hearse/core/lib/phone";
import { ActionForm } from "@hearse/core/components/ActionForm";
import { Field, PageHead } from "@hearse/core/components/ui";
import { enquire } from "../actions";

export const metadata = { title: "Contact" };
export default async function Contact() {
  const s = await getSettings();
  return (
    <>
      <PageHead title="Talk to us" tone="kuntun" stamp="keep">Ask about a hearse, a long journey or anything else for the funeral.</PageHead>
      <div className="wrap grid gap-12 py-12 md:grid-cols-[1.5fr_1fr]">
        <ActionForm action={enquire} submit="Send message">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Your name"><input name="name" className="input" required maxLength={120} autoComplete="name" /></Field>
            <Field label="Phone"><input name="phone" type="tel" className="input" required autoComplete="tel" /></Field>
          </div>
          <Field label="Email (optional)"><input name="email" type="email" className="input" autoComplete="email" /></Field>
          <Field label="Message"><textarea name="message" rows={6} className="input" required maxLength={2000} /></Field>
        </ActionForm>
        <div className="space-y-5 text-lg">
          {s.phone && <p><span className="block text-sm text-soft">Phone</span><a className="link" href={`tel:${s.phone}`}>{displayPhone(s.phone)}</a></p>}
          {s.whatsapp && <p><span className="block text-sm text-soft">WhatsApp</span><a className="link" href={`https://wa.me/${s.whatsapp.replace(/\D/g, "")}`}>{displayPhone(s.whatsapp)}</a></p>}
          {s.email && <p><span className="block text-sm text-soft">Email</span><a className="link break-all" href={`mailto:${s.email}`}>{s.email}</a></p>}
          {s.address && <p className="whitespace-pre-line"><span className="block text-sm text-soft">Office</span>{s.address}</p>}
        </div>
      </div>
    </>
  );
}

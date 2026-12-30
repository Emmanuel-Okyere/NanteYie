"use server";
import type { Result } from "@hearse/core/components/ActionForm";
import { db } from "@hearse/core/lib/db";
import { esc, layout } from "@hearse/core/lib/mail";
import { mail } from "@hearse/core/lib/notify";
import { toE164 } from "@hearse/core/lib/phone";
import { tooMany } from "@hearse/core/lib/rate";
import { getSettings } from "@hearse/core/lib/settings";

export async function enquire(_: Result, fd: FormData): Promise<Result> {
  const g = (k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max);
  const phone = toE164(g("phone", 40)), name = g("name", 120), message = g("message", 2000), email = g("email", 200) || null;
  if (!phone) return { error: "Enter a phone number we can call, such as 024 123 4567." };
  if (!name || !message) return { error: "Please fill in your name and message." };
  if (await tooMany("enquire", 5, 60)) return { error: "Too many messages. Please call us instead." };
  await db.enquiry.create({ data: { name, phone, email, message } });
  const s = await getSettings();
  if (s.email) await mail(s.email, `Enquiry from ${name}`, layout(s.name, "New enquiry", `<p>${esc(name)}, ${esc(phone)}</p><p>${esc(message)}</p>`)).catch((e) => console.error(e));
  return { ok: "Thank you. We have your message and will call you back." };
}

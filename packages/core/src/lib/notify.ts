import "server-only";
import { fullPlace } from "./places";
import { after } from "next/server";
import { db } from "./db";
import { cedis, niceDate } from "./format";
import { adminUrl, appUrl, button, esc, htmlToText, layout, sendMail } from "./mail";
import { sendSms } from "./sms";
import { getSettings } from "./settings";

type Kind = "received" | "paid" | "confirmed" | "cancelled" | "moved";

/** Tells the family by SMS and email, and the office by email. Sending happens after the page has answered. */
export async function tell(bookingId: string, kind: Kind) {
  const run = () => send(bookingId, kind).catch((e) => console.error("[notify]", e));
  try { after(run); } catch { await run(); } // outside a request (tests, scripts) there is nothing to wait for
}

async function send(bookingId: string, kind: Kind) {
  const b = await db.booking.findUniqueOrThrow({ where: { id: bookingId }, include: { payments: true, hearse: true, user: true } });
  const s = await getSettings();
  const paid = b.payments.filter((p) => p.status === "SUCCESS").reduce((n, p) => n + p.amount, 0);
  const when = `${niceDate(b.date)} at ${b.time}`;
  const left = Math.max(0, b.total - paid);
  const text: Record<Kind, [string, string]> = {
    received: ["We have your booking", b.status === "PENDING_PAYMENT"
      ? `Booking ${b.ref} for ${when} is saved. Pay the deposit of ${cedis(b.deposit)} to hold the date.`
      : `Booking ${b.ref} for ${when} is with our team. We will call you to confirm.`],
    paid: b.attention
      ? ["We received your payment", `We received your payment for ${b.ref}. We need to check the date with you and will call you shortly.`]
      : ["Payment received", `Payment received for ${b.ref}. ${b.status === "CONFIRMED" ? `Your booking for ${when} is confirmed. ` : ""}${left ? `Balance: ${cedis(left)}.` : "It is fully paid."}`],
    confirmed: ["Your booking is confirmed", `Booking ${b.ref} is confirmed for ${when}.`],
    cancelled: ["Your booking was cancelled", `Booking ${b.ref} for ${when} was cancelled. Call us if this is a mistake.`],
    moved: ["Your booking has changed", `Booking ${b.ref} is now set for ${when}.`],
  };
  const [title, line] = text[kind];
  const link = appUrl(`/booking/${b.ref}`);
  // a booking staff made for someone has no page that person can open
  const own = b.user.role === "CUSTOMER";
  const jobs = [sms(b.phone, `${s.name}: ${line}${own ? ` ${link}` : ""}`)];
  if (b.email) jobs.push(mail(b.email, `${title} (${b.ref})`, layout(s.name, title, `<p>Dear ${esc(b.contactName)},</p><p>${esc(line)}</p>${own ? `<p>${button(link, "See your booking")}</p>` : ""}`)));
  if (s.email && kind !== "confirmed" && kind !== "moved")
    jobs.push(mail(s.email, `${b.ref}: ${title}`, layout(s.name, title,
      `<p>${esc(b.contactName)}, ${esc(b.phone)}</p><p>${esc(b.hearse?.name ?? "Services only")}, ${esc(when)}<br>${esc(fullPlace(b.pickupTown, b.pickupDetail))}<br>to ${esc(fullPlace(b.destTown, b.destDetail))}</p><p>Total ${cedis(b.total)}, paid ${cedis(paid)}</p>${b.attention ? `<p><b>${esc(b.attention)}</b></p>` : ""}${adminUrl("/") && `<p>${button(adminUrl(`/bookings/${b.id}`), "Open booking")}</p>`}`)));
  await Promise.all(jobs);
}

const status = (r: { ok: boolean; error?: string }) => (r.ok ? "SENT" : /isn't set up/.test(r.error ?? "") ? "NOT_SET_UP" : "FAILED");

export async function sms(to: string, body: string, logAs?: string) {
  const r = await sendSms(to, body);
  await db.message.create({ data: { channel: "SMS", to, body: logAs ?? body, status: status(r), error: r.ok ? null : r.error } });
}
export async function mail(to: string, subject: string, html: string, logAs?: string) {
  const body = htmlToText(html);
  const r = await sendMail(to, subject, html, body);
  await db.message.create({ data: { channel: "EMAIL", to, subject, body: logAs ?? body, status: status(r), error: r.ok ? null : r.error } });
}

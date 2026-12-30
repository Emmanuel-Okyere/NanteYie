import "server-only";
import crypto from "crypto";
import { db } from "./db";
import { IS_ADMIN } from "./app";
import { adminUrl, appUrl, button, esc, layout } from "./mail";
import { mail, sms } from "./notify";
import { secret } from "./session";
import { getSettings } from "./settings";

/** Reset links: `<user id>.<expiry>.<signature>`. The signature covers the current password hash, so each works once. */
type Target = { id: string; passwordHash: string };
const sign = (u: Target, exp: string) =>
  crypto.createHmac("sha256", secret()).update(JSON.stringify(["password-reset", u.id, exp, u.passwordHash])).digest().subarray(0, 18).toString("base64url");

export function resetToken(u: Target) {
  const exp = Math.floor(Date.now() / 1000 + 3600).toString(36);
  return `${u.id}.${exp}.${sign(u, exp)}`;
}
export async function resetUser(token: string) {
  const [id, exp, mac, extra] = token.split(".");
  if (!id || !exp || !mac || extra !== undefined || !(parseInt(exp, 36) * 1000 > Date.now())) return null;
  const u = await db.user.findUnique({ where: { id } });
  if (!u?.isActive || (IS_ADMIN && u.role === "CUSTOMER")) return null;
  const a = Buffer.from(mac), b = Buffer.from(sign(u, exp));
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? u : null;
}
export async function sendReset(u: Target & { name: string; phone: string; email: string | null }) {
  const s = await getSettings(), link = (IS_ADMIN ? adminUrl : appUrl)(`/reset/${resetToken(u)}`);
  await Promise.all([
    // the message log is readable by staff, so it keeps the text without the link
    sms(u.phone, `${s.name}: choose a new password here, within 1 hour: ${link}`, "Password reset link"),
    u.email ? mail(u.email, "Reset your password", layout(s.name, "Reset your password", `<p>Hello ${esc(u.name)},</p><p>Use this button within one hour to choose a new password.</p><p>${button(link, "Choose a new password")}</p><p>If you didn't ask for this, ignore this message.</p>`), "Password reset link") : null,
  ]);
}

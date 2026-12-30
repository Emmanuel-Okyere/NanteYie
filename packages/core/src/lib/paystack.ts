import "server-only";
import crypto from "crypto";

/** Paystack (paystack.com/docs/api/transaction). Amounts are in pesewas, as ours are. */
const API = () => (process.env.PAYSTACK_API_URL || "https://api.paystack.co").replace(/\/$/, "");
export const paystackOn = () => !!process.env.PAYSTACK_SECRET_KEY;

async function call<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API()}${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const json = (await res.json().catch(() => null)) as { status?: boolean; message?: string; data?: T } | null;
  if (!res.ok || !json?.status || !json.data) throw new Error(json?.message || `Paystack answered ${res.status}`);
  return json.data;
}

export const initialize = (i: { email: string; amount: number; reference: string; callback_url: string; metadata: object }) =>
  call<{ authorization_url: string }>("/transaction/initialize", { ...i, currency: "GHS" });

export const verify = (reference: string) =>
  call<{ status: string; amount: number; currency: string; reference: string }>(`/transaction/verify/${encodeURIComponent(reference)}`);

/** Paystack signs each webhook with the secret key */
export function signedByPaystack(raw: string, signature: string | null) {
  if (!paystackOn() || !signature) return false;
  const want = Buffer.from(crypto.createHmac("sha512", process.env.PAYSTACK_SECRET_KEY!).update(raw).digest("hex"));
  const got = Buffer.from(signature);
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}

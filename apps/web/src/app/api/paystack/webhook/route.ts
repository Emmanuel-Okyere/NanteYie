import { settlePaystack } from "@hearse/core/lib/bookings";
import { signedByPaystack } from "@hearse/core/lib/paystack";

export async function POST(req: Request) {
  const raw = await req.text();
  if (!signedByPaystack(raw, req.headers.get("x-paystack-signature"))) return new Response("Bad signature", { status: 401 });
  const e = JSON.parse(raw) as { event?: string; data?: { reference?: string } };
  // an error here answers 500, and Paystack tries again later
  if (e.event === "charge.success" && e.data?.reference) await settlePaystack(e.data.reference);
  return new Response("ok");
}

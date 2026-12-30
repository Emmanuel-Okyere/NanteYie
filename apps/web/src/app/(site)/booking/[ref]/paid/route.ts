import { NextResponse } from "next/server";
import { settlePaystack } from "@hearse/core/lib/bookings";
import { appUrl } from "@hearse/core/lib/mail";

/** Paystack sends the customer back here. We ask Paystack itself whether the money came in. */
export async function GET(req: Request, { params }: { params: Promise<{ ref: string }> }) {
  const reference = new URL(req.url).searchParams.get("reference") ?? "";
  const ok = await settlePaystack(reference).catch((e) => { console.error("[paystack] verify", e); return false; });
  return NextResponse.redirect(appUrl(`/booking/${encodeURIComponent((await params).ref)}?${ok ? "new=1" : "paid=no"}`));
}

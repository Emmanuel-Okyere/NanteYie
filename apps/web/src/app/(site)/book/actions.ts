"use server";
import { redirect } from "next/navigation";
import type { Result } from "@hearse/core/components/ActionForm";
import { getUser } from "@hearse/core/lib/auth";
import { submitBooking } from "@hearse/core/lib/booking-form";
import { Refused, startPayment } from "@hearse/core/lib/bookings";
import { paystackOn } from "@hearse/core/lib/paystack";

export async function book(_: Result, fd: FormData): Promise<Result> {
  const user = await getUser();
  if (!user) return { error: "Your sign-in has ended. Please sign in again to finish the booking." };
  const r = await submitBooking(fd, user.id);
  if (!r.booking) return { error: r.error };
  let go = `/booking/${r.booking.ref}?new=1`;
  if (paystackOn()) go = await startPayment(r.booking.ref).catch((e) => { if (e instanceof Refused) return go; throw e; });
  redirect(go);
}

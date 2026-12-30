"use server";
import { redirect } from "next/navigation";
import type { Result } from "@hearse/core/components/ActionForm";
import { requireStaff } from "@hearse/core/lib/auth";
import { submitBooking } from "@hearse/core/lib/booking-form";

export async function bookForFamily(_: Result, fd: FormData): Promise<Result> {
  const me = await requireStaff();
  const r = await submitBooking(fd, me.id, true);
  if (!r.booking) return { error: r.error };
  redirect(`/bookings/${r.booking.id}`);
}

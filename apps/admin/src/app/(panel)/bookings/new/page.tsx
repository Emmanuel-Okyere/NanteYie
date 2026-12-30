import Link from "next/link";
import { BookingForm } from "@hearse/core/components/BookingForm";
import { requireStaff } from "@hearse/core/lib/auth";
import { bookingChoices } from "@hearse/core/lib/booking-form";
import { bookingWindow, today } from "@hearse/core/lib/format";
import { bookForFamily } from "./actions";

export default async function NewBooking() {
  await requireStaff();
  const { settings: s, time, ...choices } = await bookingChoices();
  return (
    <div className="max-w-6xl">
      <Link href="/bookings" className="link text-sm">Bookings</Link>
      <h1 className="mt-3 font-display text-3xl">Book for a family</h1>
      <p className="mt-2 text-soft">Enter the family&apos;s own name and phone, so messages reach them. Take the deposit yourself and record it on the booking.</p>
      <BookingForm staff action={bookForFamily} {...choices} phone={s.phone} depositPct={s.depositPct} online={false} first={today()} last={bookingWindow(s).last} maxDays={s.maxDays} time={time} resume={false} me={{ name: "", phone: "", email: "" }}
        start={{ hearseId: choices.hearses[0]?.id ?? "", date: "", days: 1 }} />
    </div>
  );
}

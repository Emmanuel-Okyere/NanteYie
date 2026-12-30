import { BookingForm } from "@hearse/core/components/BookingForm";
import { PageHead } from "@hearse/core/components/ui";
import { getUser } from "@hearse/core/lib/auth";
import { bookingChoices } from "@hearse/core/lib/booking-form";
import { bookingWindow, isDate } from "@hearse/core/lib/format";
import { paystackOn } from "@hearse/core/lib/paystack";
import { displayPhone } from "@hearse/core/lib/phone";
import { book } from "./actions";

export const metadata = { title: "Book" };

export default async function Book({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const [{ settings: s, hearses, services, taken, time }, u] = await Promise.all([bookingChoices(), getUser()]);
  return (
    <>
      <PageHead title="Hold the date" stamp="road">It takes about five minutes. You see the full price before you {paystackOn() ? "pay anything" : "send it"}.</PageHead>
      <div className="wrap"><BookingForm
        action={book} hearses={hearses} services={services} taken={taken} phone={s.phone} depositPct={s.depositPct} online={paystackOn()} {...bookingWindow(s)} maxDays={s.maxDays} time={time} resume={q.resume === "1"}
        me={u ? { name: u.name, phone: displayPhone(u.phone), email: u.email ?? "" } : null}
        start={{
          hearseId: hearses.find((h) => h.slug === q.hearse)?.id ?? (q.service ? "" : hearses[0]?.id ?? ""),
          serviceId: services.find((x) => x.slug === q.service)?.id,
          date: q.date && isDate(q.date) ? q.date : "", days: Math.min(s.maxDays, Math.max(1, Math.floor(Number(q.days)) || 1)),
        }}
      /></div>
    </>
  );
}

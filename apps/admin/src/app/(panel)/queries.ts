import type { Prisma } from "@prisma/client";
/** Bookings staff must act on */
export const WAITING = (): Prisma.BookingWhereInput => ({
  OR: [{ attention: { not: null } }, { status: "REQUESTED", OR: [{ holdUntil: null }, { holdUntil: { gt: new Date() } }] }],
});

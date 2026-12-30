"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Result } from "@hearse/core/components/ActionForm";
import { Refused, startPayment } from "@hearse/core/lib/bookings";
import { requireUser } from "@hearse/core/lib/auth";
import { db } from "@hearse/core/lib/db";
import { tooMany } from "@hearse/core/lib/rate";
import { saveUpload } from "@hearse/core/lib/storage";

/** The booking, if the signed-in person may act on it */
async function mine(ref: string) {
  const u = await requireUser();
  const b = await db.booking.findUnique({ where: { ref }, include: { _count: { select: { documents: true } } } });
  return b?.userId === u.id ? b : null;
}

export async function pay(ref: string, _: Result): Promise<Result> {
  if (!(await mine(ref))) return { error: "Booking not found." };
  if (await tooMany("pay", 20, 60)) return { error: "Too many tries. Please wait a while or call us." };
  let url: string;
  try { url = await startPayment(ref); } catch (e) { if (e instanceof Refused) return { error: e.message }; throw e; }
  redirect(url);
}

export async function addDocument(ref: string, _: Result, fd: FormData): Promise<Result> {
  const b = await mine(ref);
  if (!b || b.status === "CANCELLED") return { error: "Documents can't be added to this booking." };
  if (b._count.documents >= 5) return { error: "This booking already has five documents." };
  if (await tooMany("doc", 15, 60)) return { error: "Too many uploads. Please wait a while." };
  const f = fd.get("file");
  if (!(f instanceof File) || !f.size) return { error: "Choose a file first." };
  const r = await saveUpload(`documents/${b.id}`, f, true);
  if ("error" in r) return r;
  await db.document.create({ data: { bookingId: b.id, name: f.name.slice(0, 120), key: r.key } });
  revalidatePath(`/booking/${ref}`);
  return { ok: "Received. Thank you." };
}

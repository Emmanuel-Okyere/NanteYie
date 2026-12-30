import "server-only";
import { NextResponse } from "next/server";
import { db } from "./db";
import { getFile } from "./storage";

/** Photos and the logo are public. Each app says who may open a family's document. */
export async function serveFile(params: Promise<{ key: string[] }>, mayOpen: (ownerId: string) => Promise<boolean>) {
  const key = (await params).key.map(decodeURIComponent).join("/");
  const no = () => new NextResponse("Not found", { status: 404 });
  const open = key.startsWith("catalog/") || key.startsWith("branding/");
  if (!open) {
    const doc = await db.document.findUnique({ where: { key }, include: { booking: { select: { userId: true } } } });
    if (!doc || !(await mayOpen(doc.booking.userId))) return no();
  }
  const file = await getFile(key);
  if (!file) return no();
  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.contentType, "X-Content-Type-Options": "nosniff",
      // each upload gets a new key, so a public file never changes
      "Cache-Control": open ? "public, max-age=31536000, immutable" : "private, no-store",
    },
  });
}

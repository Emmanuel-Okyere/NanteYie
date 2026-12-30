import "server-only";
import { headers } from "next/headers";
import { db } from "./db";

/** True when this has happened too often lately. Counts the attempt. */
export async function tooMany(what: string, max: number, minutes: number, who?: string) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `${what}:${who ?? ip}`;
  const since = new Date(Date.now() - minutes * 60_000);
  const count = await db.rateHit.count({ where: { key, createdAt: { gt: since } } });
  if (count >= max) return true;
  await db.rateHit.create({ data: { key } });
  await db.rateHit.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 86400_000) } } });
  return false;
}

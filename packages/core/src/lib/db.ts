import { PrismaClient } from "@prisma/client";

process.env.DIRECT_URL ||= process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "";

/** Neon pauses when idle and takes a few seconds to wake; Prisma's defaults give up too early */
function withTimeouts(url: string | undefined) {
  if (!url) return undefined;
  const u = new URL(url);
  for (const k of ["connect_timeout", "pool_timeout"]) if (!u.searchParams.has(k)) u.searchParams.set(k, "20");
  return u.toString();
}

const g = globalThis as unknown as { prisma?: PrismaClient };
const datasourceUrl = withTimeouts(process.env.DATABASE_URL);
export const db = g.prisma ?? new PrismaClient({ ...(datasourceUrl ? { datasourceUrl } : {}), transactionOptions: { maxWait: 15_000, timeout: 15_000 } });
if (process.env.NODE_ENV !== "production") g.prisma = db;

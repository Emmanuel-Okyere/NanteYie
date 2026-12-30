import "server-only";
import { cache } from "react";
import { db } from "./db";

export const getSettings = cache(async () =>
  (await db.settings.findUnique({ where: { id: "site" } })) ?? db.settings.upsert({ where: { id: "site" }, create: {}, update: {} }));

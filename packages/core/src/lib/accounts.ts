import "server-only";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { hashPassword } from "./auth";
import { db } from "./db";
import { toE164 } from "./phone";

export const Password = z.string().min(8, "Choose a password with at least 8 characters.").max(72, "That password is too long.");
export const Phone = z.string().transform((v, ctx) => toE164(v) ?? (ctx.addIssue({ code: "custom", message: "Enter a phone number such as 024 123 4567." }), z.NEVER));
export const Email = z.union([z.literal(""), z.email("Check the email address.")]).optional().transform((v) => v?.toLowerCase() || null);
export const Person = z.object({ name: z.string().trim().min(2, "Enter your name.").max(120), phone: Phone, email: Email });
export const Register = Person.extend({ password: Password });

/** Creates an account. The role is never taken from what was sent. */
export async function createUser(d: z.output<typeof Register>, role: "CUSTOMER" | "STAFF" | "OWNER" = "CUSTOMER") {
  const { password, ...rest } = d;
  try {
    return { user: await db.user.create({ data: { ...rest, role, passwordHash: await hashPassword(password) } }) };
  } catch (e) {
    if (taken(e)) return { error: "An account with that phone number or email already exists. Sign in instead." };
    throw e;
  }
}
export const taken = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";

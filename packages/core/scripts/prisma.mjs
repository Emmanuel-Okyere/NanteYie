#!/usr/bin/env node
/** Runs the Prisma CLI, giving migrations a direct (unpooled) connection: Neon's pooler can't hold the migration lock. */
import { spawnSync } from "node:child_process";
import path from "node:path";

const cwd = path.join(import.meta.dirname, "..");

const env = { ...process.env };
const args = process.argv.slice(2);
if (!env.DATABASE_URL) {
  if (args[0] !== "generate") { console.error("DATABASE_URL is not set"); process.exit(1); }
  env.DATABASE_URL = "postgresql://build:build@localhost:5432/build"; // generate doesn't connect
}
const direct = new URL(env.DIRECT_URL || env.DATABASE_URL_UNPOOLED || env.DATABASE_URL);
direct.hostname = direct.hostname.replace("-pooler.", ".");
if (!direct.searchParams.has("connect_timeout")) direct.searchParams.set("connect_timeout", "30");
env.DIRECT_URL = direct.toString();
const run = () => spawnSync("npx", ["prisma", ...args], { stdio: "inherit", env, cwd }).status ?? 1;
let status = run();
// both apps deploy at once: the second may have to wait for the first to finish with the tables
for (let i = 0; status && args.join(" ") === "migrate deploy" && i < 2; i++) { spawnSync("sleep", ["10"]); status = run(); }
process.exit(status);

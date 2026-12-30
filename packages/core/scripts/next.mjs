/** Runs Next with the one .env.local both apps share, at the top of the project. On Vercel there is no file: settings come from the project. */
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const env = path.join(import.meta.dirname, "../../../.env.local");
if (existsSync(env)) process.loadEnvFile(env);
createRequire(import.meta.url)("next/dist/bin/next");

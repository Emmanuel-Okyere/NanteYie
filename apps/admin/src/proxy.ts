import { keepSession } from "@hearse/core/lib/keep-session";

export const proxy = keepSession;
export const config = { matcher: ["/((?!_next/|img/|favicon.ico|icon.svg|robots.txt|api/files/catalog|api/files/branding).*)"] };

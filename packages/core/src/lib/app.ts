/** The website and the admin share this code. Each app names itself in its next.config.ts */
export const IS_ADMIN = process.env.HEARSE_APP === "admin";
export const APP = IS_ADMIN ? "admin" : "web";
/** Where someone lands after signing in */
export const HOME = IS_ADMIN ? "/" : "/account";

import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE, bearer, cookieOptions, verifyAccessToken } from "./session";
import { rotateRefreshToken } from "./tokens";

/**
 * Keeps browser sessions alive: when the 15-minute access token has run out, swaps the refresh token for a new pair.
 * It doesn't decide who may see what. Every page and action checks that itself (lib/auth).
 */
export async function keepSession(req: NextRequest) {
  const forward = new Headers(req.headers);
  forward.set("x-return-to", req.nextUrl.pathname + req.nextUrl.search);
  const pass = () => NextResponse.next({ request: { headers: forward } });

  const refresh = req.cookies.get(REFRESH_COOKIE)?.value;
  if (!refresh || bearer(req.headers.get("authorization")) || (await verifyAccessToken(req.cookies.get(ACCESS_COOKIE)?.value))) return pass();

  let pair;
  try {
    pair = await rotateRefreshToken(refresh, { userAgent: req.headers.get("user-agent"), ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() });
  } catch (e) {
    console.error("[auth] refresh failed", e);
    return pass(); // database trouble shouldn't sign anyone out
  }
  if (!pair) {
    req.cookies.delete(ACCESS_COOKIE);
    forward.set("cookie", req.cookies.toString());
    const res = pass();
    res.cookies.delete(ACCESS_COOKIE);
    res.cookies.delete(REFRESH_COOKIE);
    return res;
  }
  req.cookies.set(ACCESS_COOKIE, pair.accessToken);
  forward.set("cookie", req.cookies.toString());
  const res = pass();
  res.cookies.set(ACCESS_COOKIE, pair.accessToken, cookieOptions(pair.accessTokenExpiresIn));
  if (pair.refreshToken) res.cookies.set(REFRESH_COOKIE, pair.refreshToken, cookieOptions(pair.refreshTokenExpiresIn));
  return res;
}

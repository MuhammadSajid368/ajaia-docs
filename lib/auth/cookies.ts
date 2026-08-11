/**
 * Demo session cookie configuration.
 * Cookie value is only the user id — resolved against the database on each request.
 */

export const SESSION_COOKIE_NAME =
  process.env.SESSION_COOKIE_NAME?.trim() || "demo_user_id";

/** 7 days — long enough for a reviewer session without living forever. */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export function getSessionCookieOptions(maxAge = SESSION_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

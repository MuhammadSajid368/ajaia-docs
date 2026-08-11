import { cookies } from "next/headers";

import {
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/cookies";
import { isPlausibleUserId } from "@/lib/auth/validation";

/**
 * Set/replace the HTTP-only demo session cookie with a verified user id.
 * Callers must ensure the user exists before invoking this.
 */
export async function createDemoSession(userId: string): Promise<void> {
  if (!isPlausibleUserId(userId)) {
    throw new Error("Cannot create session with invalid user id");
  }

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, userId, getSessionCookieOptions());
}

/** Clear the demo session cookie. */
export async function clearDemoSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    ...getSessionCookieOptions(0),
    maxAge: 0,
  });
}

/** Read the raw user id from the session cookie (not validated against DB). */
export async function getSessionUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!value || !isPlausibleUserId(value)) {
    return null;
  }

  return value;
}

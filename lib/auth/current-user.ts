import { redirect } from "next/navigation";

import type { DemoUser } from "@/lib/auth/types";
import { getSessionUserId } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors/app-error";

/**
 * Resolve the current demo user from the session cookie + database.
 * Returns null when unauthenticated or the cookie is invalid / stale.
 */
export async function getCurrentUser(): Promise<DemoUser | null> {
  const userId = await getSessionUserId();
  if (!userId) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  return user;
}

/**
 * Same as getCurrentUser, but throws AppError(UNAUTHORIZED) when missing.
 * Prefer this in API handlers / server actions.
 */
export async function requireCurrentUser(): Promise<DemoUser> {
  const user = await getCurrentUser();

  if (!user) {
    throw new AppError("UNAUTHORIZED", "Authentication required");
  }

  return user;
}

/**
 * Page-route helper: redirect unauthenticated visitors to /login.
 */
export async function requireCurrentUserOrRedirect(
  loginPath = "/login",
): Promise<DemoUser> {
  const user = await getCurrentUser();

  if (!user) {
    redirect(loginPath);
  }

  return user;
}

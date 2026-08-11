export type { DemoUser, DemoUserEmail } from "@/lib/auth/types";
export { DEMO_USER_EMAILS } from "@/lib/auth/types";
export {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  getSessionCookieOptions,
} from "@/lib/auth/cookies";
export {
  createDemoSession,
  clearDemoSession,
  getSessionUserId,
} from "@/lib/auth/session";
export {
  getCurrentUser,
  requireCurrentUser,
  requireCurrentUserOrRedirect,
} from "@/lib/auth/current-user";
export { isPlausibleUserId } from "@/lib/auth/validation";

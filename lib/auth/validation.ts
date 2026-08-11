/**
 * Lightweight validation for client-supplied demo user identifiers.
 * Existence is always re-checked against the database.
 */

const USER_ID_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;

export function isPlausibleUserId(value: unknown): value is string {
  return typeof value === "string" && USER_ID_PATTERN.test(value);
}

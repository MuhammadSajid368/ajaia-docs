/**
 * Lightweight demo-user identity used by the upcoming cookie session layer.
 * No OAuth — authentication is "pick a seeded demo user".
 */
export type DemoUser = {
  id: string;
  name: string;
  email: string;
};

export const DEMO_USER_EMAILS = [
  "alice@example.com",
  "bob@example.com",
  "sarah@example.com",
] as const;

export type DemoUserEmail = (typeof DEMO_USER_EMAILS)[number];

import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../lib/generated/prisma/client";

/**
 * Seeded demo users for session-based assessment auth (no OAuth).
 * Stable emails make it easy to switch users in the upcoming auth layer.
 */
const DEMO_USERS = [
  { name: "Alice Johnson", email: "alice@example.com" },
  { name: "Bob Smith", email: "bob@example.com" },
  { name: "Sarah Khan", email: "sarah@example.com" },
] as const;

function createPrismaClient() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }

  const adapter = new PrismaBetterSqlite3({ url });
  return new PrismaClient({ adapter });
}

async function main() {
  const prisma = createPrismaClient();

  try {
    for (const user of DEMO_USERS) {
      await prisma.user.upsert({
        where: { email: user.email },
        update: { name: user.name },
        create: {
          name: user.name,
          email: user.email,
        },
      });
    }

    console.log("Seeded demo users:");
    for (const user of DEMO_USERS) {
      console.log(`  - ${user.name} <${user.email}>`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});

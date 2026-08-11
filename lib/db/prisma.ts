import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/lib/generated/prisma/client";

import { ensureSqliteSchemaAndSeed } from "@/lib/db/ensure-sqlite";
import {
  ensureSqliteParentDirectory,
  resolveSqliteUrl,
} from "@/lib/db/sqlite-url";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  const configured = process.env.DATABASE_URL;

  if (!configured) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env and configure it.",
    );
  }

  const url = resolveSqliteUrl(configured);
  ensureSqliteParentDirectory(url);
  // Bootstrap schema + demo users (needed on Vercel /tmp cold starts).
  ensureSqliteSchemaAndSeed(url);

  const adapter = new PrismaBetterSqlite3({ url });
  return new PrismaClient({ adapter });
}

/**
 * Shared Prisma client singleton.
 * Reuses the same instance across hot reloads (dev) and warm serverless isolates.
 */
export const prisma = globalForPrisma.prisma ?? createPrismaClient();

globalForPrisma.prisma = prisma;

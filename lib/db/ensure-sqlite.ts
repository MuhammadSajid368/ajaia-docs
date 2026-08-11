import Database from "better-sqlite3";

import { sqliteFilePathFromUrl } from "@/lib/db/sqlite-url";

/**
 * Stable demo user ids so sessions survive process restarts when the DB
 * is re-seeded (important for ephemeral /tmp deployments).
 */
export const DEMO_SEED_USERS = [
  {
    id: "demo_user_alice",
    name: "Alice Johnson",
    email: "alice@example.com",
  },
  {
    id: "demo_user_bob",
    name: "Bob Smith",
    email: "bob@example.com",
  },
  {
    id: "demo_user_sarah",
    name: "Sarah Khan",
    email: "sarah@example.com",
  },
] as const;

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS "Document" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "ownerId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Document_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "DocumentShare" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "documentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DocumentShare_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DocumentShare_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");
CREATE INDEX IF NOT EXISTS "Document_ownerId_idx" ON "Document"("ownerId");
CREATE INDEX IF NOT EXISTS "DocumentShare_userId_idx" ON "DocumentShare"("userId");
CREATE UNIQUE INDEX IF NOT EXISTS "DocumentShare_documentId_userId_key" ON "DocumentShare"("documentId", "userId");
`;

/**
 * Ensure schema + demo users exist for a SQLite file URL.
 * Safe to call on every cold start; uses IF NOT EXISTS / upserts.
 */
export function ensureSqliteSchemaAndSeed(url: string): void {
  const filePath = sqliteFilePathFromUrl(url);
  const db = new Database(filePath);

  try {
    db.exec(SCHEMA_SQL);

    const upsert = db.prepare(`
      INSERT INTO "User" ("id", "name", "email", "createdAt", "updatedAt")
      VALUES (@id, @name, @email, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      ON CONFLICT("email") DO UPDATE SET
        "name" = excluded."name",
        "updatedAt" = CURRENT_TIMESTAMP
    `);

    const tx = db.transaction(() => {
      for (const user of DEMO_SEED_USERS) {
        upsert.run(user);
      }
    });
    tx();
  } finally {
    db.close();
  }
}

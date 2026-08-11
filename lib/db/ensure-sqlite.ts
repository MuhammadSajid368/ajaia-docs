import Database from "better-sqlite3";
import { createClient } from "@libsql/client";

import {
  DEMO_SEED_USERS,
  SCHEMA_STATEMENTS,
  SEED_USER_SQL,
} from "@/lib/db/schema-sql";
import { sqliteFilePathFromUrl } from "@/lib/db/sqlite-url";

/**
 * Ensure schema + demo users exist for a local SQLite file URL.
 */
export function ensureSqliteSchemaAndSeed(url: string): void {
  const filePath = sqliteFilePathFromUrl(url);
  const db = new Database(filePath);

  try {
    for (const statement of SCHEMA_STATEMENTS) {
      db.exec(statement);
    }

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

/**
 * Ensure schema + demo users on a shared Turso / remote libSQL database.
 * Required on Vercel so every serverless isolate sees the same data.
 */
export async function ensureLibsqlSchemaAndSeed(
  url: string,
  authToken?: string,
): Promise<void> {
  const client = createClient({
    url,
    authToken,
  });

  try {
    for (const statement of SCHEMA_STATEMENTS) {
      await client.execute(statement);
    }

    for (const user of DEMO_SEED_USERS) {
      await client.execute({
        sql: SEED_USER_SQL,
        args: [user.id, user.name, user.email],
      });
    }
  } finally {
    client.close();
  }
}

export { DEMO_SEED_USERS };

import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "@/lib/generated/prisma/client";

import {
  ensureLibsqlSchemaAndSeed,
  ensureSqliteSchemaAndSeed,
} from "@/lib/db/ensure-sqlite";
import {
  ensureSqliteParentDirectory,
  resolveSqliteUrl,
} from "@/lib/db/sqlite-url";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaInit: Promise<PrismaClient> | undefined;
};

function tursoConfig(): { url: string; authToken?: string } | null {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  if (!url) {
    return null;
  }

  return {
    url,
    authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined,
  };
}

/**
 * Prefer a shared Turso (libSQL) database when configured.
 * On Vercel this is required — local SQLite files are not shared across
 * serverless isolates, which caused create→open 404s.
 */
async function createPrismaClient(): Promise<PrismaClient> {
  const turso = tursoConfig();

  if (turso) {
    await ensureLibsqlSchemaAndSeed(turso.url, turso.authToken);
    const adapter = new PrismaLibSql({
      url: turso.url,
      authToken: turso.authToken,
    });
    return new PrismaClient({ adapter });
  }

  if (process.env.VERCEL) {
    throw new Error(
      "Vercel deployments need a shared Turso database. " +
        "File SQLite under /tmp is per-isolate: create document works, " +
        "then open returns 404 on another instance. " +
        "Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in Vercel project env " +
        "(free at https://turso.tech). See README → Deploying on Vercel.",
    );
  }

  const configured = process.env.DATABASE_URL;
  if (!configured) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env and configure it.",
    );
  }

  const url = resolveSqliteUrl(configured);
  ensureSqliteParentDirectory(url);
  ensureSqliteSchemaAndSeed(url);

  const adapter = new PrismaBetterSqlite3({ url });
  return new PrismaClient({ adapter });
}

function getPrismaClient(): Promise<PrismaClient> {
  if (globalForPrisma.prisma) {
    return Promise.resolve(globalForPrisma.prisma);
  }

  if (!globalForPrisma.prismaInit) {
    globalForPrisma.prismaInit = createPrismaClient().then((client) => {
      globalForPrisma.prisma = client;
      return client;
    });
  }

  return globalForPrisma.prismaInit;
}

/**
 * Lazy path proxy: `await prisma.user.findMany()` awaits client init first.
 * Avoids top-level await (incompatible with `tsx --test` CJS).
 */
function createLazyPrisma(): PrismaClient {
  function createPathProxy(path: string[]): unknown {
    return new Proxy(function lazyPrismaPath() {}, {
      get(_target, prop) {
        if (prop === "then") {
          return undefined;
        }
        if (typeof prop === "symbol") {
          return undefined;
        }
        return createPathProxy([...path, prop]);
      },
      apply(_target, _thisArg, args) {
        return getPrismaClient().then((client) => {
          if (path.length === 0) {
            throw new Error("Invalid Prisma client call");
          }

          let target: unknown = client;
          for (const segment of path.slice(0, -1)) {
            target = (target as Record<string, unknown>)[segment];
          }

          const methodName = path[path.length - 1]!;
          const method = (target as Record<string, unknown>)[methodName];
          if (typeof method !== "function") {
            throw new Error(`Prisma.${path.join(".")} is not a function`);
          }

          return (method as (...fnArgs: unknown[]) => unknown).apply(
            target,
            args,
          );
        });
      },
    });
  }

  return createPathProxy([]) as PrismaClient;
}

/**
 * Shared Prisma client for app + tests.
 * Use as today: `await prisma.user.findMany(...)`.
 */
export const prisma: PrismaClient =
  globalForPrisma.prisma ?? createLazyPrisma();

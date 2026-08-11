import fs from "node:fs";
import path from "node:path";

/**
 * Serverless hosts (Vercel) only allow writes under /tmp.
 * Local/dev keeps DATABASE_URL (typically file:./prisma/dev.db).
 */
export function resolveSqliteUrl(configuredUrl: string): string {
  if (process.env.VERCEL || process.env.USE_TMP_SQLITE === "1") {
    return "file:/tmp/ajaia-docs.db";
  }

  return configuredUrl;
}

/**
 * Convert a Prisma SQLite URL (file:...) to an absolute filesystem path.
 */
export function sqliteFilePathFromUrl(url: string): string {
  if (!url.startsWith("file:")) {
    throw new Error(`Expected a file: SQLite URL, got: ${url}`);
  }

  const filePath = url.slice("file:".length);

  // file:/tmp/foo.db  →  /tmp/foo.db
  // file:./prisma/dev.db  →  relative to cwd
  // file:C:/... on Windows is uncommon; Prisma usually uses file:./...
  if (
    filePath.startsWith("./") ||
    filePath.startsWith(".\\") ||
    (!path.isAbsolute(filePath) && !filePath.startsWith("/"))
  ) {
    return path.resolve(process.cwd(), filePath);
  }

  return filePath;
}

/**
 * Create the parent directory for the SQLite file when missing.
 * Required on cold starts when using a nested path under /tmp or local prisma/.
 */
export function ensureSqliteParentDirectory(url: string): void {
  const filePath = sqliteFilePathFromUrl(url);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

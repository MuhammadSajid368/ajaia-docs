import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Native / driver packages should not be bundled into the Edge graph.
  serverExternalPackages: [
    "better-sqlite3",
    "@prisma/adapter-better-sqlite3",
    "@prisma/adapter-libsql",
    "@libsql/client",
  ],
};

export default nextConfig;

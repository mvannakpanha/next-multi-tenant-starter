import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma 7: connection URLs live here (CLI/migrations), not in schema.prisma.
// The runtime client gets its connection via a driver adapter — see lib/db/client.ts.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Direct (non-pooled) connection for migrations; falls back to DATABASE_URL
    // for local dev where there is no pooler.
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL!,
  },
});

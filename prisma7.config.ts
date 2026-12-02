import "dotenv/config";
import { defineConfig } from "prisma/config";

/** Fallback allows `prisma generate` without a live database. */
const databaseUrl =
  process.env.DATABASE_URL ??
  "postgresql://tstppm:tstppm@localhost:5432/tstppm?schema=public";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: databaseUrl,
  },
});

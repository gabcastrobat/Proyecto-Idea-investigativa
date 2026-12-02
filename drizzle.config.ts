import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// drizzle-kit lee DATABASE_URL de .env.local (o del entorno) para aplicar migraciones en Neon.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "" },
});

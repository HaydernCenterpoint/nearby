import { getMigrations } from "better-auth/db/migration";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import Database from "better-sqlite3";

async function main() {
  const envFile = join(process.cwd(), ".env.local");
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const { auth } = await import("../src/lib/auth");
  const configured = process.env.DATABASE_PATH || "app.db";
  const db = new Database(isAbsolute(configured) ? configured : join(process.cwd(), "data", configured));
  mkdirSync(dirname(db.name), { recursive: true });
  const { runMigrations } = await getMigrations({ ...auth.options, database: db });
  await runMigrations();
  console.log(`Auth tables are ready at ${db.name}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

import { resolve } from "node:path";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import { createDatabaseClient } from "./client";

const migrationsFolder = resolve(import.meta.dir, "../../drizzle");
const { db, sqlite, databasePath } = createDatabaseClient();

try {
  migrate(db, { migrationsFolder });
  console.log(`Catalog migrations applied to ${databasePath}`);
} finally {
  sqlite.close();
}

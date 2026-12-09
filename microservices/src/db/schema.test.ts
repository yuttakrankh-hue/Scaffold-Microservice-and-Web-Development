import { afterEach, beforeEach, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import * as schema from "./schema";

let sqlite: Database;

beforeEach(() => {
  sqlite = new Database(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON;");
  migrate(drizzle(sqlite, { schema }), { migrationsFolder: "./drizzle" });
});

afterEach(() => sqlite.close());

test("ข้อมูลถูกต้องบันทึกสำเร็จและ isActive เริ่มต้นเป็น true", () => {
  const db = drizzle(sqlite, { schema });
  db.insert(schema.resources)
    .values({ id: "r-1", code: "EQ-001", name: "โปรเจกเตอร์", createdAt: new Date() })
    .run();

  const rows = db.select().from(schema.resources).all();
  expect(rows.length).toBe(1);
  expect(rows[0]?.isActive).toBe(true);
});

test("code ซ้ำถูกปฏิเสธด้วย UNIQUE", () => {
  const insert = sqlite.query(
    'INSERT INTO "resources" ("id", "code", "name", "created_at") VALUES (?, ?, ?, ?)',
  );
  insert.run("r-1", "EQ-001", "โปรเจกเตอร์", Date.now());

  expect(() => insert.run("r-2", "EQ-001", "จอภาพ", Date.now()))
    .toThrow(/UNIQUE constraint failed: resources\.code/);
});

test("name เป็น NULL ถูกปฏิเสธด้วย NOT NULL", () => {
  const insert = sqlite.query(
    'INSERT INTO "resources" ("id", "code", "name", "created_at") VALUES (?, ?, NULL, ?)',
  );

  expect(() => insert.run("r-3", "EQ-002", Date.now()))
    .toThrow(/NOT NULL constraint failed: resources\.name/);
});

test("id เป็น NULL ถูกปฏิเสธด้วย NOT NULL", () => {
  const insert = sqlite.query(
    'INSERT INTO "resources" ("id", "code", "name", "created_at") VALUES (NULL, ?, ?, ?)',
  );

  expect(() => insert.run("EQ-003", "ไม่มีรหัส", Date.now()))
    .toThrow(/NOT NULL constraint failed: resources\.id/);
});

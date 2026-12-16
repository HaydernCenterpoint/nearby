import "server-only";
import { randomBytes } from "node:crypto";
import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { getD1 } from "./cloudflare-db";
import type { BusinessDemo } from "./demo";
import type { Place } from "./places";

export type SavedDemo = { id: string; place: Place; demo: BusinessDemo; createdAt: string };
let database: Database.Database | null = null;

function open() {
  if (database) return database;
  const configured = process.env.DATABASE_PATH || "app.db";
  const file = isAbsolute(configured) ? configured : join(/*turbopackIgnore: true*/ process.cwd(), "data", configured);
  mkdirSync(dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("busy_timeout = 5000");
  db.exec(`
    CREATE TABLE IF NOT EXISTS business_demos (
      id TEXT PRIMARY KEY,
      place_json TEXT NOT NULL,
      demo_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    CREATE INDEX IF NOT EXISTS business_demos_created_idx ON business_demos(created_at);
  `);
  database = db;
  return db;
}

type Row = { id: string; place_json: string; demo_json: string; created_at: string };

function parse(row: Row): SavedDemo | null {
  try {
    return { id: row.id, place: JSON.parse(row.place_json) as Place, demo: JSON.parse(row.demo_json) as BusinessDemo, createdAt: row.created_at };
  } catch {
    return null;
  }
}

export async function saveDemo(place: Place, demo: BusinessDemo): Promise<SavedDemo> {
  const id = randomBytes(8).toString("base64url");
  const placeJson = JSON.stringify(place);
  const demoJson = JSON.stringify(demo);
  const d1 = await getD1();
  if (d1) {
    const result = await d1.prepare("INSERT INTO business_demos (id, place_json, demo_json) VALUES (?, ?, ?)").bind(id, placeJson, demoJson).run();
    const row = await d1.prepare("SELECT id, place_json, demo_json, created_at FROM business_demos WHERE id = ?").bind(id).first<Row>();
    const saved = row ? parse(row) : null;
    if (saved) return saved;
    if (result.meta.changes) throw new Error("Could not read saved demo");
  }
  const db = open();
  db.prepare("INSERT INTO business_demos (id, place_json, demo_json) VALUES (?, ?, ?)").run(id, placeJson, demoJson);
  const row = db.prepare("SELECT id, place_json, demo_json, created_at FROM business_demos WHERE id = ?").get(id) as Row;
  const saved = parse(row);
  if (!saved) throw new Error("Could not read saved demo");
  return saved;
}

export async function getDemo(id: string): Promise<SavedDemo | null> {
  if (!/^[A-Za-z0-9_-]{8,40}$/.test(id)) return null;
  const d1 = await getD1();
  if (d1) {
    const row = await d1.prepare("SELECT id, place_json, demo_json, created_at FROM business_demos WHERE id = ?").bind(id).first<Row>();
    return row ? parse(row) : null;
  }
  const row = open().prepare("SELECT id, place_json, demo_json, created_at FROM business_demos WHERE id = ?").get(id) as Row | undefined;
  return row ? parse(row) : null;
}

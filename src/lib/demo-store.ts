import { randomBytes } from "node:crypto";
import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { getD1 } from "./cloudflare-db";
import type { BusinessDemo } from "./demo";
import {
  COUNT_EVENTS_SQL,
  DAY_WINDOW_MS,
  MINUTE_WINDOW_MS,
  OLDEST_EVENT_SQL,
  RESERVE_DEMO_SLOT_SQL,
  computeRetryAfterSeconds,
  resolveDemoQuotaLimits,
  type DemoQuotaResult,
} from "./demo-quota";
import type { Place } from "./places";

export type SavedDemo = { id: string; place: Place; demo: BusinessDemo; createdAt: string };
export type DemoSummary = { id: string; name: string; createdAt: string };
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
      user_id TEXT,
      place_json TEXT NOT NULL,
      demo_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    CREATE TABLE IF NOT EXISTS demo_generation_events (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
  const columns = db.prepare("PRAGMA table_info(business_demos)").all() as { name: string }[];
  if (!columns.some((column) => column.name === "user_id")) db.exec("ALTER TABLE business_demos ADD COLUMN user_id TEXT");
  db.exec(`
    CREATE INDEX IF NOT EXISTS business_demos_created_idx ON business_demos(created_at);
    CREATE INDEX IF NOT EXISTS business_demos_user_idx ON business_demos(user_id);
    CREATE INDEX IF NOT EXISTS demo_generation_events_user_created_idx ON demo_generation_events(user_id, created_at);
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

function summarize(row: { id: string; place_json: string; created_at: string }): DemoSummary {
  try {
    return { id: row.id, name: (JSON.parse(row.place_json) as Place).name, createdAt: row.created_at };
  } catch {
    return { id: row.id, name: "Website demo", createdAt: row.created_at };
  }
}

// One statement both checks the limits and records the attempt, so two
// concurrent requests cannot both pass the last slot.
export async function reserveDemoGenerationSlot(userId: string, nowMs = Date.now()): Promise<DemoQuotaResult> {
  const limits = resolveDemoQuotaLimits();
  const eventId = randomBytes(12).toString("base64url");
  const nowIso = new Date(nowMs).toISOString();
  const minuteCutoff = new Date(nowMs - MINUTE_WINDOW_MS).toISOString();
  const dayCutoff = new Date(nowMs - DAY_WINDOW_MS).toISOString();
  const bindArgs = [
    eventId, userId, nowIso,
    userId, minuteCutoff, limits.perMinute,
    userId, dayCutoff, limits.perDay,
  ];
  const d1 = await getD1();
  if (d1) {
    const result = await d1.prepare(RESERVE_DEMO_SLOT_SQL).bind(...bindArgs).run();
    if (result.meta.changes === 1) return { allowed: true, eventId };
    const minuteRow = await d1.prepare(COUNT_EVENTS_SQL).bind(userId, minuteCutoff).first<{ count: number }>();
    const minuteBlocked = (minuteRow?.count ?? 0) >= limits.perMinute;
    const windowMs = minuteBlocked ? MINUTE_WINDOW_MS : DAY_WINDOW_MS;
    const cutoff = minuteBlocked ? minuteCutoff : dayCutoff;
    const oldest = await d1.prepare(OLDEST_EVENT_SQL).bind(userId, cutoff).first<{ created_at: string }>();
    return {
      allowed: false,
      reason: minuteBlocked ? "minute" : "day",
      retryAfterSeconds: computeRetryAfterSeconds(oldest?.created_at ?? null, windowMs, nowMs),
      limit: minuteBlocked ? limits.perMinute : limits.perDay,
    };
  }
  const db = open();
  const result = db.prepare(RESERVE_DEMO_SLOT_SQL).run(...bindArgs);
  if (result.changes === 1) return { allowed: true, eventId };
  const minuteRow = db.prepare(COUNT_EVENTS_SQL).get(userId, minuteCutoff) as { count: number } | undefined;
  const minuteBlocked = (minuteRow?.count ?? 0) >= limits.perMinute;
  const windowMs = minuteBlocked ? MINUTE_WINDOW_MS : DAY_WINDOW_MS;
  const cutoff = minuteBlocked ? minuteCutoff : dayCutoff;
  const oldest = db.prepare(OLDEST_EVENT_SQL).get(userId, cutoff) as { created_at: string } | undefined;
  return {
    allowed: false,
    reason: minuteBlocked ? "minute" : "day",
    retryAfterSeconds: computeRetryAfterSeconds(oldest?.created_at ?? null, windowMs, nowMs),
    limit: minuteBlocked ? limits.perMinute : limits.perDay,
  };
}

export async function saveDemo(place: Place, demo: BusinessDemo, userId: string): Promise<SavedDemo> {
  const id = randomBytes(8).toString("base64url");
  const placeJson = JSON.stringify(place);
  const demoJson = JSON.stringify(demo);
  const d1 = await getD1();
  if (d1) {
    await d1.prepare("INSERT INTO business_demos (id, user_id, place_json, demo_json) VALUES (?, ?, ?, ?)").bind(id, userId, placeJson, demoJson).run();
    const row = await d1.prepare("SELECT id, place_json, demo_json, created_at FROM business_demos WHERE id = ?").bind(id).first<Row>();
    const saved = row ? parse(row) : null;
    if (!saved) throw new Error("Could not read saved demo");
    return saved;
  }
  const db = open();
  db.prepare("INSERT INTO business_demos (id, user_id, place_json, demo_json) VALUES (?, ?, ?, ?)").run(id, userId, placeJson, demoJson);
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

export async function listUserDemos(userId: string): Promise<DemoSummary[]> {
  const sql = "SELECT id, place_json, created_at FROM business_demos WHERE user_id = ? ORDER BY created_at DESC LIMIT 100";
  const d1 = await getD1();
  if (d1) {
    const result = await d1.prepare(sql).bind(userId).all<{ id: string; place_json: string; created_at: string }>();
    return result.results.map(summarize);
  }
  const rows = open().prepare(sql).all(userId) as { id: string; place_json: string; created_at: string }[];
  return rows.map(summarize);
}

export async function deleteDemo(id: string, userId: string): Promise<boolean> {
  if (!/^[A-Za-z0-9_-]{8,40}$/.test(id)) return false;
  const d1 = await getD1();
  if (d1) {
    const result = await d1.prepare("DELETE FROM business_demos WHERE id = ? AND user_id = ?").bind(id, userId).run();
    return result.meta.changes > 0;
  }
  return open().prepare("DELETE FROM business_demos WHERE id = ? AND user_id = ?").run(id, userId).changes > 0;
}

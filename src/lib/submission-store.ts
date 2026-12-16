import "server-only";
import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { normalizeSubmission, type Submission, type SubmissionResult } from "./submissions";
import { getD1 } from "./cloudflare-db";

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
    CREATE TABLE IF NOT EXISTS business_submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      address TEXT NOT NULL DEFAULT '',
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      website TEXT,
      phone TEXT,
      status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'rejected')),
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    CREATE INDEX IF NOT EXISTS business_submissions_status_idx ON business_submissions(status);
    CREATE INDEX IF NOT EXISTS business_submissions_user_idx ON business_submissions(user_id);
  `);
  database = db;
  return db;
}

type Row = {
  id: number; name: string; category: string; address: string; lat: number; lng: number;
  website: string | null; phone: string | null; status: Submission["status"]; created_at: string;
};

function toSubmission(row: Row): Submission {
  return {
    id: row.id, name: row.name, category: row.category, address: row.address, lat: row.lat, lng: row.lng,
    website: row.website, phone: row.phone, status: row.status, createdAt: row.created_at,
  };
}

export async function listPublicSubmissions(): Promise<Submission[]> {
  const d1 = await getD1();
  if (d1) {
    const result = await d1.prepare("SELECT id, name, category, address, lat, lng, website, phone, status, created_at FROM business_submissions WHERE status = 'approved' ORDER BY id DESC LIMIT 500").all<Row>();
    return result.results.map(toSubmission);
  }
  const rows = open().prepare("SELECT id, name, category, address, lat, lng, website, phone, status, created_at FROM business_submissions WHERE status = 'approved' ORDER BY id DESC LIMIT 500").all() as Row[];
  return rows.map(toSubmission);
}

export async function listUserSubmissions(userId: string): Promise<Submission[]> {
  const d1 = await getD1();
  if (d1) {
    const result = await d1.prepare("SELECT id, name, category, address, lat, lng, website, phone, status, created_at FROM business_submissions WHERE user_id = ? ORDER BY id DESC LIMIT 100").bind(userId).all<Row>();
    return result.results.map(toSubmission);
  }
  const rows = open().prepare("SELECT id, name, category, address, lat, lng, website, phone, status, created_at FROM business_submissions WHERE user_id = ? ORDER BY id DESC LIMIT 100").all(userId) as Row[];
  return rows.map(toSubmission);
}

export async function createSubmission(userId: string, raw: unknown): Promise<SubmissionResult> {
  const parsed = normalizeSubmission(raw);
  if (!parsed.ok) return parsed;
  const value = parsed.value;
  const d1 = await getD1();
  if (d1) {
    const duplicate = await d1.prepare("SELECT id FROM business_submissions WHERE lower(trim(name)) = lower(?) AND abs(lat - ?) < 0.001 AND abs(lng - ?) < 0.001 LIMIT 1").bind(value.name, value.lat, value.lng).first<{ id: number }>();
    if (duplicate) return { ok: false, error: "A business with this name is already listed at this location." };
    const result = await d1.prepare("INSERT INTO business_submissions (user_id, name, category, address, lat, lng, website, phone) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(userId, value.name, value.category, value.address, value.lat, value.lng, value.website || null, value.phone || null).run();
    const row = await d1.prepare("SELECT id, name, category, address, lat, lng, website, phone, status, created_at FROM business_submissions WHERE id = ?").bind(result.meta.last_row_id).first<Row>();
    if (!row) return { ok: false, error: "Couldn’t read the saved business." };
    return { ok: true, submission: toSubmission(row) };
  }
  const db = open();
  const duplicate = db.prepare(
    "SELECT id FROM business_submissions WHERE lower(trim(name)) = lower(?) AND abs(lat - ?) < 0.001 AND abs(lng - ?) < 0.001 LIMIT 1",
  ).get(value.name, value.lat, value.lng) as { id: number } | undefined;
  if (duplicate) return { ok: false, error: "A business with this name is already listed at this location." };
  const result = db.prepare(
    "INSERT INTO business_submissions (user_id, name, category, address, lat, lng, website, phone) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(userId, value.name, value.category, value.address, value.lat, value.lng, value.website || null, value.phone || null);
  const row = db.prepare("SELECT id, name, category, address, lat, lng, website, phone, status, created_at FROM business_submissions WHERE id = ?").get(Number(result.lastInsertRowid)) as Row;
  return { ok: true, submission: toSubmission(row) };
}

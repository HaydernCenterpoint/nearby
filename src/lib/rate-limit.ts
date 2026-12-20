import { createHash, randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import Database from "better-sqlite3";
import { getCloudflareContext } from "@opennextjs/cloudflare";

type D1Like = {
  prepare(sql: string): {
    bind(...values: unknown[]): {
      first<T>(): Promise<T | null>;
      run(): Promise<{ meta: { changes: number } }>;
    };
  };
};

function getD1(): D1Like | null {
  try {
    return (getCloudflareContext().env as { DB?: D1Like }).DB ?? null;
  } catch {
    return null;
  }
}

let database: Database.Database | null = null;
let databasePath = "";

function openLocal(): Database.Database {
  const configured = process.env.DATABASE_PATH || "app.db";
  const file = configured === ":memory:" ? configured : isAbsolute(configured) ? configured : join(/*turbopackIgnore: true*/ process.cwd(), "data", configured);
  if (database && databasePath === file) return database;
  if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
  const db = new Database(file);
  if (file !== ":memory:") db.pragma("journal_mode = WAL");
  db.pragma("busy_timeout = 5000");
  db.exec(`
    CREATE TABLE IF NOT EXISTS rate_events (
      id TEXT PRIMARY KEY,
      bucket TEXT NOT NULL,
      key_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS rate_events_bucket_key_created_idx ON rate_events(bucket, key_hash, created_at);
    CREATE TABLE IF NOT EXISTS place_cache (
      cache_key TEXT PRIMARY KEY,
      payload_json TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS place_cache_expires_idx ON place_cache(expires_at);
  `);
  database = db;
  databasePath = file;
  return db;
}

export function hashRateKey(raw: string): string {
  const salt = process.env.BETTER_AUTH_SECRET || "nearby-local-rate-salt";
  return createHash("sha256").update(`${salt}:${raw}`).digest("hex").slice(0, 32);
}

export function clientIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip")?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

export type RateLimitResult =
  | { allowed: true }
  | { allowed: false; retryAfterSeconds: number };

const INSERT_SQL = `
  INSERT INTO rate_events (id, bucket, key_hash, created_at)
  SELECT ?, ?, ?, ?
  WHERE (SELECT COUNT(*) FROM rate_events WHERE bucket = ? AND key_hash = ? AND created_at >= ?) < ?
`;

const OLDEST_SQL = `
  SELECT created_at FROM rate_events
  WHERE bucket = ? AND key_hash = ? AND created_at >= ?
  ORDER BY created_at ASC
  LIMIT 1
`;

export async function consumeRateLimit({
  bucket,
  key,
  limit,
  windowMs,
  nowMs = Date.now(),
}: {
  bucket: string;
  key: string;
  limit: number;
  windowMs: number;
  nowMs?: number;
}): Promise<RateLimitResult> {
  const id = randomBytes(10).toString("base64url");
  const keyHash = hashRateKey(key);
  const cutoff = nowMs - windowMs;
  const d1 = getD1();

  if (d1) {
    const result = await d1.prepare(INSERT_SQL).bind(id, bucket, keyHash, nowMs, bucket, keyHash, cutoff, limit).run();
    if (result.meta.changes === 1) {
      if (Math.random() < 0.02) {
        d1.prepare("DELETE FROM rate_events WHERE bucket = ? AND created_at < ?").bind(bucket, nowMs - Math.max(windowMs, 86_400_000)).run().catch(() => {});
      }
      return { allowed: true };
    }
    const oldest = await d1.prepare(OLDEST_SQL).bind(bucket, keyHash, cutoff).first<{ created_at: number }>();
    const retryAfterSeconds = oldest ? Math.max(1, Math.ceil((oldest.created_at + windowMs - nowMs) / 1000)) : Math.ceil(windowMs / 1000);
    return { allowed: false, retryAfterSeconds };
  }

  const db = openLocal();
  const result = db.prepare(INSERT_SQL).run(id, bucket, keyHash, nowMs, bucket, keyHash, cutoff, limit);
  if (result.changes === 1) {
    if (Math.random() < 0.05) {
      db.prepare("DELETE FROM rate_events WHERE bucket = ? AND created_at < ?").run(bucket, nowMs - Math.max(windowMs, 86_400_000));
    }
    return { allowed: true };
  }
  const oldest = db.prepare(OLDEST_SQL).get(bucket, keyHash, cutoff) as { created_at: number } | undefined;
  const retryAfterSeconds = oldest ? Math.max(1, Math.ceil((oldest.created_at + windowMs - nowMs) / 1000)) : Math.ceil(windowMs / 1000);
  return { allowed: false, retryAfterSeconds };
}

export async function getCache<T>(cacheKey: string, nowMs = Date.now()): Promise<T | null> {
  if (process.env.NEARBY_DISABLE_CACHE === "1") return null;
  const d1 = getD1();
  try {
    const row = d1
      ? await d1.prepare("SELECT payload_json, expires_at FROM place_cache WHERE cache_key = ?").bind(cacheKey).first<{ payload_json: string; expires_at: number }>()
      : (openLocal().prepare("SELECT payload_json, expires_at FROM place_cache WHERE cache_key = ?").get(cacheKey) as { payload_json: string; expires_at: number } | undefined);
    if (!row || row.expires_at <= nowMs) return null;
    return JSON.parse(row.payload_json) as T;
  } catch {
    return null;
  }
}

export async function setCache(cacheKey: string, payload: unknown, ttlMs: number, nowMs = Date.now()): Promise<void> {
  if (process.env.NEARBY_DISABLE_CACHE === "1") return;
  const json = JSON.stringify(payload);
  if (json.length > 500_000) return;
  const expiresAt = nowMs + ttlMs;
  const d1 = getD1();
  try {
    if (d1) {
      await d1.prepare("INSERT OR REPLACE INTO place_cache (cache_key, payload_json, expires_at) VALUES (?, ?, ?)").bind(cacheKey, json, expiresAt).run();
      if (Math.random() < 0.02) {
        d1.prepare("DELETE FROM place_cache WHERE expires_at <= ?").bind(nowMs).run().catch(() => {});
      }
      return;
    }
    const db = openLocal();
    db.prepare("INSERT OR REPLACE INTO place_cache (cache_key, payload_json, expires_at) VALUES (?, ?, ?)").run(cacheKey, json, expiresAt);
    if (Math.random() < 0.05) {
      db.prepare("DELETE FROM place_cache WHERE expires_at <= ?").run(nowMs);
    }
  } catch {
    // Cache writes are best-effort and should never fail a search.
  }
}

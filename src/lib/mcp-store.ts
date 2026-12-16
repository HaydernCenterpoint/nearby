import "server-only";
import Database from "better-sqlite3";
import { createHash, randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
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
    CREATE TABLE IF NOT EXISTS mcp_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      label TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      token_prefix TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      last_used_at TEXT,
      revoked_at TEXT
    );
    CREATE INDEX IF NOT EXISTS mcp_tokens_user_idx ON mcp_tokens(user_id);
    CREATE INDEX IF NOT EXISTS mcp_tokens_hash_idx ON mcp_tokens(token_hash);
  `);
  database = db;
  return db;
}

export type AgentToken = {
  id: number;
  label: string;
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
};

type TokenRow = { id: number; label: string; token_prefix: string; created_at: string; last_used_at: string | null };

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function listAgentTokens(userId: string): Promise<AgentToken[]> {
  const d1 = await getD1();
  if (d1) {
    const result = await d1.prepare("SELECT id, label, token_prefix, created_at, last_used_at FROM mcp_tokens WHERE user_id = ? AND revoked_at IS NULL ORDER BY id DESC").bind(userId).all<TokenRow>();
    return result.results.map((row) => ({ id: row.id, label: row.label, prefix: row.token_prefix, createdAt: row.created_at, lastUsedAt: row.last_used_at }));
  }
  const rows = open().prepare(
    "SELECT id, label, token_prefix, created_at, last_used_at FROM mcp_tokens WHERE user_id = ? AND revoked_at IS NULL ORDER BY id DESC",
  ).all(userId) as TokenRow[];
  return rows.map((row) => ({
    id: row.id, label: row.label, prefix: row.token_prefix, createdAt: row.created_at, lastUsedAt: row.last_used_at,
  }));
}

export async function createAgentToken(userId: string, rawLabel: unknown): Promise<{ token: string; record: AgentToken }> {
  const label = typeof rawLabel === "string" ? rawLabel.trim().slice(0, 60) || "Agent connection" : "Agent connection";
  const token = `nby_${randomBytes(32).toString("base64url")}`;
  const d1 = await getD1();
  if (d1) {
    const result = await d1.prepare("INSERT INTO mcp_tokens (user_id, label, token_hash, token_prefix) VALUES (?, ?, ?, ?)").bind(userId, label, hashToken(token), token.slice(0, 12)).run();
    const row = await d1.prepare("SELECT id, label, token_prefix, created_at, last_used_at FROM mcp_tokens WHERE id = ?").bind(result.meta.last_row_id).first<TokenRow>();
    if (!row) throw new Error("Could not read agent token");
    return { token, record: { id: row.id, label: row.label, prefix: row.token_prefix, createdAt: row.created_at, lastUsedAt: row.last_used_at } };
  }
  const db = open();
  const result = db.prepare(
    "INSERT INTO mcp_tokens (user_id, label, token_hash, token_prefix) VALUES (?, ?, ?, ?)",
  ).run(userId, label, hashToken(token), token.slice(0, 12));
  const row = db.prepare("SELECT id, label, token_prefix, created_at, last_used_at FROM mcp_tokens WHERE id = ?").get(Number(result.lastInsertRowid)) as TokenRow;
  return {
    token,
    record: { id: row.id, label: row.label, prefix: row.token_prefix, createdAt: row.created_at, lastUsedAt: row.last_used_at },
  };
}

export async function revokeAgentToken(userId: string, rawId: unknown) {
  const id = typeof rawId === "number" ? rawId : Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) return false;
  const d1 = await getD1();
  if (d1) {
    const result = await d1.prepare("UPDATE mcp_tokens SET revoked_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ? AND user_id = ? AND revoked_at IS NULL").bind(id, userId).run();
    return result.meta.changes > 0;
  }
  const result = open().prepare("UPDATE mcp_tokens SET revoked_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ? AND user_id = ? AND revoked_at IS NULL").run(id, userId);
  return result.changes > 0;
}

export async function userIdForAgentToken(rawToken: string | null): Promise<string | null> {
  if (!rawToken || rawToken.length < 20 || rawToken.length > 200) return null;
  const d1 = await getD1();
  if (d1) {
    const row = await d1.prepare("SELECT id, user_id FROM mcp_tokens WHERE token_hash = ? AND revoked_at IS NULL").bind(hashToken(rawToken)).first<{ id: number; user_id: string }>();
    if (!row) return null;
    await d1.prepare("UPDATE mcp_tokens SET last_used_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").bind(row.id).run();
    return row.user_id;
  }
  const db = open();
  const row = db.prepare("SELECT id, user_id FROM mcp_tokens WHERE token_hash = ? AND revoked_at IS NULL").get(hashToken(rawToken)) as { id: number; user_id: string } | undefined;
  if (!row) return null;
  db.prepare("UPDATE mcp_tokens SET last_used_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").run(row.id);
  return row.user_id;
}

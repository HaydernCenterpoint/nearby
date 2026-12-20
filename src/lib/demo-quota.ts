export type DemoQuotaLimits = {
  perMinute: number;
  perDay: number;
};

export type DemoQuotaResult =
  | { allowed: true; eventId: string }
  | { allowed: false; reason: "minute" | "day"; retryAfterSeconds: number; limit: number };

export const MINUTE_WINDOW_MS = 60_000;
export const DAY_WINDOW_MS = 86_400_000;

export const DEFAULT_DEMO_QUOTA_LIMITS: DemoQuotaLimits = {
  perMinute: 3,
  perDay: 10,
};

function parsePositiveInt(value: string | undefined, fallback: number) {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function resolveDemoQuotaLimits(env: Record<string, string | undefined> = process.env): DemoQuotaLimits {
  return {
    perMinute: parsePositiveInt(env.DEMO_RATE_LIMIT_PER_MINUTE, DEFAULT_DEMO_QUOTA_LIMITS.perMinute),
    perDay: parsePositiveInt(env.DEMO_DAILY_LIMIT, DEFAULT_DEMO_QUOTA_LIMITS.perDay),
  };
}

export const RESERVE_DEMO_SLOT_SQL = `
  INSERT INTO demo_generation_events (id, user_id, created_at)
  SELECT ?, ?, ?
  WHERE
    (SELECT COUNT(*) FROM demo_generation_events WHERE user_id = ? AND created_at >= ?) < ?
    AND (SELECT COUNT(*) FROM demo_generation_events WHERE user_id = ? AND created_at >= ?) < ?
`;

export const OLDEST_EVENT_SQL = `
  SELECT created_at FROM demo_generation_events
  WHERE user_id = ? AND created_at >= ?
  ORDER BY created_at ASC
  LIMIT 1
`;

export const COUNT_EVENTS_SQL = `
  SELECT COUNT(*) AS count FROM demo_generation_events
  WHERE user_id = ? AND created_at >= ?
`;

export function computeRetryAfterSeconds(oldestIso: string | null, windowMs: number, nowMs: number) {
  if (!oldestIso) return Math.ceil(windowMs / 1000);
  const oldestMs = Date.parse(oldestIso);
  if (!Number.isFinite(oldestMs)) return Math.ceil(windowMs / 1000);
  return Math.max(1, Math.ceil((oldestMs + windowMs - nowMs) / 1000));
}

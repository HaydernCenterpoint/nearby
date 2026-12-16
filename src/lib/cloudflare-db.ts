import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export type D1Database = {
  prepare(sql: string): {
    bind(...values: unknown[]): { first<T>(): Promise<T | null>; all<T>(): Promise<{ results: T[] }>; run(): Promise<{ meta: { changes: number; last_row_id: number } }> };
    first<T>(): Promise<T | null>;
    all<T>(): Promise<{ results: T[] }>;
    run(): Promise<{ meta: { changes: number; last_row_id: number } }>;
  };
};

export async function getD1(): Promise<D1Database | null> {
  try {
    const context = await getCloudflareContext({ async: true });
    return (context.env as { DB?: D1Database }).DB ?? null;
  } catch {
    return null;
  }
}

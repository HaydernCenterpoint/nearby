import { connection, NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

type D1Like = { prepare(sql: string): { first<T>(): Promise<T | null> } };

function getD1(): D1Like | null {
  try {
    return (getCloudflareContext().env as { DB?: D1Like }).DB ?? null;
  } catch {
    return null;
  }
}

export async function GET() {
  await connection();
  const headers = { "Cache-Control": "no-store" };
  const d1 = getD1();
  if (d1) {
    try {
      await d1.prepare("SELECT 1 AS ok").first<{ ok: number }>();
      return NextResponse.json({ ok: true, database: "d1" }, { headers });
    } catch {
      return NextResponse.json({ ok: false, database: "d1" }, { status: 503, headers });
    }
  }
  return NextResponse.json({ ok: true, database: "local" }, { headers });
}

import { NextResponse } from "next/server";
import { AuditError, auditSite } from "@/lib/site-audit";

const requestsByClient = new Map<string, { count: number; resetAt: number }>();
const MINUTE_LIMIT = 8;

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

function isRateLimited(client: string) {
  const now = Date.now();
  if (requestsByClient.size > 5000) {
    for (const [key, entry] of requestsByClient) if (entry.resetAt <= now) requestsByClient.delete(key);
  }
  const entry = requestsByClient.get(client);
  if (!entry || entry.resetAt <= now) {
    requestsByClient.set(client, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > MINUTE_LIMIT;
}

export async function POST(request: Request) {
  const client = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  if (isRateLimited(client)) return errorResponse("Too many audits in a short time. Wait a minute and try again.", 429);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Invalid request.", 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body) || typeof (body as Record<string, unknown>).url !== "string") {
    return errorResponse("A website URL is required.", 400);
  }
  const url = (body as Record<string, unknown>).url as string;
  if (!url.trim() || url.length > 2048) return errorResponse("Enter a valid website URL of at most 2,048 characters.", 400);

  try {
    const audit = await auditSite(url);
    return NextResponse.json({ audit }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof AuditError) return errorResponse(error.message, error.status);
    console.error("Site audit failed", error instanceof Error ? error.name : "unknown");
    return errorResponse("The site could not be audited. Review it manually and enter your observation below.", 502);
  }
}

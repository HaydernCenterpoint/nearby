import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isDemoLanguage } from "@/lib/demo-copy";
import { generateBusinessDemo } from "@/lib/demo-store";
import { normalizePlace } from "@/lib/place-input";

const MAX_REQUEST_BYTES = 16_384;
const NO_STORE = { "Cache-Control": "no-store" };

function errorJson(error: string, status: number, extraHeaders?: Record<string, string>) {
  return NextResponse.json({ error }, { status, headers: { ...NO_STORE, ...extraHeaders } });
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return errorJson("Sign in to generate a website demo.", 401);

  let rawText: string;
  try { rawText = await request.text(); } catch { return errorJson("Invalid request.", 400); }
  if (rawText.length > MAX_REQUEST_BYTES) return errorJson("Request is too large.", 413);

  let body: unknown;
  try { body = JSON.parse(rawText); } catch { return errorJson("Invalid request.", 400); }

  const place = normalizePlace(body);
  if (!place) return errorJson("A valid business is required.", 400);
  const fields = body && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : {};
  const language = isDemoLanguage(fields.language) ? fields.language : "en";
  const result = await generateBusinessDemo(place, session.user.id, fields.note, language);
  if (!result.ok) {
    return errorJson(result.error, result.status, result.retryAfterSeconds ? { "Retry-After": String(result.retryAfterSeconds) } : undefined);
  }
  return NextResponse.json({ demo: result.demo }, { status: 201, headers: NO_STORE });
}

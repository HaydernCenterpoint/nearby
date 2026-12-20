import { NextResponse } from "next/server";
import { normalizePlace } from "@/lib/place-input";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit";
import { researchBusiness } from "@/lib/research";

export async function POST(request: Request) {
  const limit = await consumeRateLimit({
    bucket: "research_ip",
    key: clientIp(request),
    limit: 20,
    windowMs: 3_600_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Rate limit reached (20 website lookups per hour). Try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const place = normalizePlace(body);
  if (!place) return NextResponse.json({ error: "A valid business is required." }, { status: 400 });
  const rawEmail = body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>).email : null;
  if (typeof rawEmail === "string" && /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(rawEmail.trim())) {
    place.email = rawEmail.trim();
  }

  try {
    const report = await researchBusiness(place);
    return NextResponse.json({ report }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not research this business right now." }, { status: 502 });
  }
}


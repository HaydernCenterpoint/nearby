import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { createSubmission } from "@/lib/submission-store";
import { submissionToPlace } from "@/lib/submissions";
import { consumeRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Sign in to add a business." }, { status: 401 });
  const limit = await consumeRateLimit({
    bucket: "submissions",
    key: session.user.id,
    limit: 10,
    windowMs: 3_600_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "You’ve reached the limit of 10 business submissions per hour. Try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  try {
    const result = await createSubmission(session.user.id, body);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
    return NextResponse.json({ place: submissionToPlace(result.submission), submission: result.submission }, { status: 201 });
  } catch {
    console.error("Business submission failed");
    return NextResponse.json({ error: "Couldn’t save the business. Try again." }, { status: 500 });
  }
}

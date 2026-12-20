import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit";

const handler = toNextJsHandler(auth);

export const GET = handler.GET;

export async function POST(request: Request) {
  if (new URL(request.url).pathname.endsWith("/email-otp/send-verification-otp")) {
    const limit = await consumeRateLimit({ bucket: "auth-otp", key: clientIp(request), limit: 5, windowMs: 60_000 });
    if (!limit.allowed) {
      return NextResponse.json(
        { message: "Too many sign-in code requests. Wait a minute and try again.", code: "RATE_LIMIT_EXCEEDED" },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds), "Cache-Control": "no-store" } },
      );
    }
  }
  return handler.POST(request);
}

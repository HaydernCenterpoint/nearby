import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { demoInputPayload, demoPrompt, normalizeDemo } from "@/lib/demo";
import { isDemoLanguage } from "@/lib/demo-copy";
import { reserveDemoGenerationSlot, saveDemo } from "@/lib/demo-store";
import { normalizePlace } from "@/lib/place-input";

const MAX_REQUEST_BYTES = 16_384;
const NO_STORE = { "Cache-Control": "no-store" };

function outputText(data: unknown) {
  const response = data as { output_text?: unknown; output?: { content?: { text?: unknown }[] }[] };
  if (typeof response.output_text === "string") return response.output_text;
  return response.output?.flatMap((item) => item.content ?? []).map((part) => typeof part.text === "string" ? part.text : "").join("") ?? "";
}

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

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return errorJson("AI demo generation is not configured. Add OPENAI_API_KEY on the server.", 503);

  let quota;
  try {
    quota = await reserveDemoGenerationSlot(session.user.id);
  } catch {
    console.error("Could not verify demo generation quota");
    return errorJson("Could not check your demo limit right now. Try again.", 500);
  }
  if (!quota.allowed) {
    const message = quota.reason === "minute"
      ? `You’ve reached the limit of ${quota.limit} demos per minute. Wait a moment and try again.`
      : `You’ve reached the daily limit of ${quota.limit} website demos. Try again later.`;
    return errorJson(message, 429, { "Retry-After": String(quota.retryAfterSeconds) });
  }

  let response: Response;
  try {
    response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        instructions: demoPrompt(language),
        input: [{ role: "user", content: [{ type: "input_text", text: demoInputPayload(place, fields.note) }] }],
        text: {
          format: {
            type: "json_schema", name: "business_demo", strict: true,
            schema: {
              type: "object", additionalProperties: false,
              required: ["headline", "intro", "cta", "ctaDetail", "services", "story", "palette", "sections", "emailSubject", "emailBody"],
              properties: {
                headline: { type: "string" }, intro: { type: "string" }, cta: { type: "string" }, ctaDetail: { type: "string" },
                services: { type: "array", minItems: 2, maxItems: 4, items: { type: "object", additionalProperties: false, required: ["name", "detail"], properties: { name: { type: "string" }, detail: { type: "string" } } } },
                story: { type: "string" }, palette: { type: "string", enum: ["sage", "terracotta", "cobalt", "ink"] },
                sections: { type: "array", minItems: 1, maxItems: 3, items: { type: "object", additionalProperties: false, required: ["heading", "body"], properties: { heading: { type: "string" }, body: { type: "string" } } } },
                emailSubject: { type: "string" }, emailBody: { type: "string" },
              },
            },
          },
        },
        max_output_tokens: 1800,
      }),
      signal: AbortSignal.timeout(45000),
    });
  } catch {
    return errorJson("OpenAI could not be reached. Try again.", 502);
  }
  if (!response.ok) {
    console.error("OpenAI demo generation failed", response.status);
    return errorJson(response.status === 429 ? "OpenAI is busy right now. Wait a moment and try again." : "OpenAI could not generate this demo.", response.status === 429 ? 429 : 502);
  }
  let raw: unknown;
  try { raw = JSON.parse(outputText(await response.json())); } catch { return errorJson("OpenAI returned an incomplete demo. Try again.", 502); }
  const demo = normalizeDemo(raw, language);
  if (!demo) return errorJson("OpenAI returned an incomplete demo. Try again.", 502);
  try {
    const saved = await saveDemo(place, demo, session.user.id);
    return NextResponse.json({ demo: saved }, { status: 201, headers: NO_STORE });
  } catch {
    console.error("Could not save generated demo");
    return errorJson("The demo was generated but could not be saved. Try again.", 500);
  }
}

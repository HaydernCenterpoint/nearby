import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { demoPrompt, normalizeDemo } from "@/lib/demo";
import { isDemoLanguage } from "@/lib/demo-copy";
import { countRecentDemos, saveDemo } from "@/lib/demo-store";
import { normalizePlace } from "@/lib/place-input";

const MINUTE_LIMIT = 5;
const DAY_LIMIT = 30;

function outputText(data: unknown) {
  const response = data as { output_text?: unknown; output?: { content?: { text?: unknown }[] }[] };
  if (typeof response.output_text === "string") return response.output_text;
  return response.output?.flatMap((item) => item.content ?? []).map((part) => typeof part.text === "string" ? part.text : "").join("") ?? "";
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Sign in to generate a website demo." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const input = body && typeof body === "object" && !Array.isArray(body) ? { ...(body as Record<string, unknown>), note: typeof (body as Record<string, unknown>).note === "string" ? String((body as Record<string, unknown>).note).slice(0, 450) : "" } : body;
  const place = normalizePlace(input);
  if (!place) return NextResponse.json({ error: "A valid business is required." }, { status: 400 });
  const language = typeof input === "object" && input && "language" in input && isDemoLanguage(input.language) ? input.language : "en";
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "AI demo generation is not configured. Add OPENAI_API_KEY on the server." }, { status: 503 });
  let recent: Awaited<ReturnType<typeof countRecentDemos>>;
  try {
    recent = await countRecentDemos(session.user.id);
  } catch (cause) {
    console.error("Could not read demo usage", cause);
    return NextResponse.json({ error: "Could not check your demo usage. Try again." }, { status: 500 });
  }
  if (recent.lastMinute >= MINUTE_LIMIT || recent.lastDay >= DAY_LIMIT) {
    const error = recent.lastMinute >= MINUTE_LIMIT ? "You’re creating demos too quickly. Wait a minute and try again." : "You’ve reached today’s limit of 30 demos. Try again tomorrow.";
    return NextResponse.json({ error }, { status: 429 });
  }
  let response: Response;
  try {
    response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        input: [{ role: "user", content: [{ type: "input_text", text: `${demoPrompt(place, language)}\n${typeof input === "object" && input && "note" in input && input.note ? `The user's observation: ${String(input.note)}` : ""}` }] }],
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
    return NextResponse.json({ error: "OpenAI could not be reached. Try again." }, { status: 502 });
  }
  if (!response.ok) {
    console.error("OpenAI demo generation failed", response.status);
    return NextResponse.json({ error: response.status === 429 ? "OpenAI is busy right now. Wait a moment and try again." : "OpenAI could not generate this demo." }, { status: response.status === 429 ? 429 : 502 });
  }
  let raw: unknown;
  try { raw = JSON.parse(outputText(await response.json())); } catch { return NextResponse.json({ error: "OpenAI returned an incomplete demo. Try again." }, { status: 502 }); }
  const demo = normalizeDemo(raw, language);
  if (!demo) return NextResponse.json({ error: "OpenAI returned an incomplete demo. Try again." }, { status: 502 });
  try {
    const saved = await saveDemo(place, demo, session.user.id);
    return NextResponse.json({ demo: saved }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    console.error("Could not save generated demo", cause);
    return NextResponse.json({ error: "The demo was generated but could not be saved. Try again." }, { status: 500 });
  }
}

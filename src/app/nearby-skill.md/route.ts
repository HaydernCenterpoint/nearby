import { connection, NextResponse } from "next/server";

export async function GET(request: Request) {
  await connection();
  const origin = new URL(process.env.BETTER_AUTH_URL || request.url).origin;
  const markdown = [
    "---",
    "name: nearby",
    "description: Find, verify, and rank the best small local businesses around any area or coordinates, inspect their public websites for contacts and socials, and prepare outreach and preview briefs. No account or login required.",
    "---",
    "",
    "# Nearby — Autonomous Local Business Plugin",
    "",
    "Connect directly to the public Nearby MCP server (no sign-in, no API key required):",
    "",
    "- MCP URL: " + origin + "/mcp",
    "- Icon: " + origin + "/nearby-icon.png",
    "- Transport: Streamable HTTP (JSON-RPC 2.0)",
    "- Manifest: " + origin + "/.well-known/mcp.json",
    "",
    "## Install once",
    "",
    "Claude Code:",
    "```bash",
    "claude mcp add --transport http nearby " + origin + "/mcp",
    "```",
    "",
    "Codex CLI:",
    "```bash",
    "codex mcp add nearby --url " + origin + "/mcp",
    "```",
    "",
    "## Full autonomous business workflow (no login)",
    "",
    "1. recommend_businesses — Pass area or lat/lng (plus optional category, contact, country, radius). Returns ranked independent businesses with verification (hasWebsite, emailValid, phoneValid, country, readiness, missing).",
    "2. research_business — Pass the listing id or name + website to inspect its live public site and contact page for real emails, phones, social links, headings, and the best contact channel (each attributed to its source URL).",
    "3. create_proposal — Build a structured website review brief with concrete observations and improvement ideas based only on verified facts.",
    "4. draft_outreach — Combine the business, research_business report, and optional demoUrl into a ready-to-send subject, message, best channel, and recipient.",
    "5. Present the draft and preview plan to the user before sending anything. Never fabricate prices, testimonials, or unverified website issues.",
    "",
  ].join("\n");
  return new NextResponse(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
      "Access-Control-Allow-Origin": "*",
    },
  });
}


import { connection, NextResponse } from "next/server";

export async function GET(request: Request) {
  await connection();
  const origin = new URL(process.env.BETTER_AUTH_URL || request.url).origin;
  const markdown = [
    "---",
    "name: nearby",
    "description: Find and rank the best small local businesses around any area or coordinates that could benefit from a new or better website, then draft respectful outreach. No sign-in required.",
    "---",
    "",
    "# Nearby — Local Business Finder Plugin",
    "",
    "Use the public read-only Nearby MCP server (no account or API key required):",
    "",
    "- MCP URL: " + origin + "/mcp",
    "- Transport: Streamable HTTP (JSON-RPC 2.0)",
    "- Machine manifest: " + origin + "/.well-known/mcp.json",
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
    "## Workflow",
    "",
    "1. Call `recommend_businesses` with the user's `area` (city/neighborhood) or `lat`/`lng` coordinates and optional `category` (`all`, `coffee`, `food`, `bakery`, `beauty`) and `radius` (1000, 3000, 5000, or 10000).",
    "   - Prioritize independent small businesses over chains.",
    "   - Share each pick's score, distance, reasons (no website, direct contact, hours listed), and recommended next action.",
    "2. Call `find_businesses` if the user wants to browse a wider list or filter by `website: \"listed\"` or `\"missing\"`.",
    "3. Call `create_proposal` for the business the user selects to prepare a review brief and a respectful owner outreach draft.",
    "4. Never fabricate prices, reviews, or unverified website issues. Nearby never sends emails on the user's behalf.",
    "",
    "## Optional write tools (token required)",
    "",
    "For inspecting live business websites (`research_business`), generating speculative AI demo pages (`generate_demo`), drafting outreach from research reports (`draft_outreach`), or adding missing listings (`submit_business`), connect to " + origin + "/api/mcp with a personal bearer token created at " + origin + "/account.",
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


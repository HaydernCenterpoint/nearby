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
    "- Growth library: " + origin + "/library",
    "- Analysis Workspace: " + origin + "/analyze",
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
    "0. list_playbooks — Import Nearby's 6 small-business growth models (AI opportunities, ad angles, website blueprints, scope tiers).",
    "1. recommend_businesses — Pass area or lat/lng (plus optional category, contact, country, radius). Returns ranked independent businesses with verification (hasWebsite, emailValid, phoneValid, country, readiness, missing).",
    "2. analyze_business — Pass the selected listing (with scanWebsite: true if it has a site) to get scale estimate, priority, matched playbook, AI/ad opportunities, recommended scope, and a direct analysisUrl link to open the interactive web Analysis Workspace.",
    "3. research_business — Deep-scan a business website and contact page for verified emails, phones, social links, headings, and best contact channel.",
    "4. create_proposal & draft_outreach — Build the final review brief and ready-to-send outreach draft with best channel and recipient.",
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


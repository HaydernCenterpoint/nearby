import { connection, NextResponse } from "next/server";

export async function GET(request: Request) {
  await connection();
  const origin = new URL(process.env.BETTER_AUTH_URL || request.url).origin;
  const BT = "`";
  const body = [
    "# Nearby",
    "",
    "> No-login plugin for AI agents to find, verify, research, and draft outreach for local businesses.",
    "",
    "## Connect an AI agent (MCP — no account required)",
    "",
    "- Public autonomous server (no login): " + origin + "/mcp",
    "- Plugin icon: " + origin + "/nearby-icon.png",
    "- Installable skill file (no login): " + origin + "/nearby-skill.md",
    "- Small-business growth library: " + origin + "/library",
    "- Interactive Analysis Workspace: " + origin + "/analyze",
    "- Human setup guide: " + origin + "/connect",
    "- Machine-readable manifest: " + origin + "/.well-known/mcp.json",
    "",
    "## Public tools (" + origin + "/mcp)",
    "",
    "- " + BT + "list_playbooks" + BT + ": Import all 6 AI-era small-business growth playbooks.",
    "- " + BT + "analyze_business" + BT + ": Produce a full analysis (scale, verification, AI opportunities, ad angles, scope tiers, agent brief, outreach draft) and direct Analysis Workspace URL.",
    "- " + BT + "recommend_businesses" + BT + ": Rank small independent local businesses around an area or coordinates, with verification status (website, email, phone, country, readiness, missing).",
    "- " + BT + "find_businesses" + BT + ": Search live OpenStreetMap listings with category, website, contact, and country filters.",
    "- " + BT + "get_business" + BT + ": Return full public details and verification profile for a listing by id.",
    "- " + BT + "research_business" + BT + ": Inspect a business public website and contact page for real emails, phones, social profiles, headings, and recommended channel (rate limited per IP).",
    "- " + BT + "create_proposal" + BT + ": Build a website review brief and respectful owner outreach draft.",
    "- " + BT + "draft_outreach" + BT + ": Combine a business, optional research report, and optional demo link into a ready-to-send subject, body, channel, and recipient.",
    "",
    "## MCP prompts (" + origin + "/mcp)",
    "",
    "- " + BT + "find_best_clients" + BT + ": Rank nearby small businesses and prepare outreach for the top pick.",
    "",
    "## Safety rules",
    "",
    "- Never claim a speculative demo is an official website approved by the business.",
    "- Verify observations before sending outreach. Nearby never sends emails on the user behalf.",
    "",
  ].join("\n");
  return new NextResponse(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}


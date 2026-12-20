import { connection, NextResponse } from "next/server";

export async function GET(request: Request) {
  await connection();
  const origin = new URL(process.env.BETTER_AUTH_URL || request.url).origin;
  const body = `# Nearby

> Find local businesses near any location, discover their website and public contact/social channels, and draft website improvement proposals.

## Connect an AI agent (MCP)

- Public read-only server (no auth required): ${origin}/mcp
- Authenticated server (personal bearer token from ${origin}/account): ${origin}/api/mcp
- Human setup guide: ${origin}/connect
- Installable skill file (no login): ${origin}/nearby-skill.md
- Machine-readable manifest: ${origin}/.well-known/mcp.json

## Public tools (${origin}/mcp)

- \`recommend_businesses\`: Rank the best small, independent local businesses around an \`area\` or \`lat\`/\`lng\` coordinates with scores, reasons, and next actions.
- \`find_businesses\`: Search live OpenStreetMap listings by city/neighborhood (\`area\`) or coordinates (\`lat\`, \`lng\`, \`radius\`), plus community submissions and the Đà Nẵng sample set. Filter by \`category\`, \`website\` (\`any\`|\`listed\`|\`missing\`), and \`query\`.
- \`get_business\`: Return full public details for a community or bundled listing by \`id\`.
- \`create_proposal\`: Build a website review brief and respectful owner outreach draft from a listing \`id\` or supplied business details.

## MCP prompts (${origin}/mcp)

- \`find_best_clients\`: Rank nearby small businesses and draft a proposal for the #1 pick.

## Authenticated tools (${origin}/api/mcp)

- \`recommend_businesses\`: Rank the best small local businesses around an area or coordinates.
- \`search_businesses\`: Search community and bundled listings.
- \`get_business\`: Get full public details for one listing.
- \`research_business\`: Fetch a business's public website and contact page to extract emails, phone numbers, social profile links (Facebook, Instagram, X, TikTok, LinkedIn, YouTube, Zalo), JSON-LD \`sameAs\`, and key headings, each with its source URL and recommended outreach channel.
- \`create_proposal\`: Create a review brief and owner message.
- \`generate_demo\`: Generate a speculative one-page website preview under the token owner's quota (3 per minute, 10 per day by default).
- \`draft_outreach\`: Turn a listing, optional \`research_business\` report, and optional demo link into an owner outreach draft with the best channel and recipient.
- \`submit_business\`: Publish a missing local business under the token owner's account.

## Safety rules

- Never claim a speculative demo is an official website approved by the business.
- Verify observations before drafting outreach. Nearby never sends emails on the user's behalf.
`;
  return new NextResponse(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}

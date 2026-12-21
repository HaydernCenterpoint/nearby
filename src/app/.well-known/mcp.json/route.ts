import { connection, NextResponse } from "next/server";

export async function GET(request: Request) {
  await connection();
  const origin = new URL(process.env.BETTER_AUTH_URL || request.url).origin;
  return NextResponse.json(
    {
      name: "nearby",
      description: "No-login plugin for AI agents to find, verify, research, and draft outreach for local businesses.",
      icon: `${origin}/nearby-icon.png`,
      homepage: origin,
      documentation: `${origin}/connect`,
      llmsTxt: `${origin}/llms.txt`,
      skillUrl: `${origin}/nearby-skill.md`,
      libraryUrl: `${origin}/library`,
      analyzeUrl: `${origin}/analyze`,
      servers: [
        {
          id: "nearby-public",
          url: `${origin}/mcp`,
          transport: "streamable-http",
          auth: "none",
          readOnly: true,
          tools: ["list_playbooks", "analyze_business", "recommend_businesses", "find_businesses", "get_business", "research_business", "create_proposal", "draft_outreach"],
          prompts: ["find_best_clients"],
        },
        {
          id: "nearby-authenticated",
          url: `${origin}/api/mcp`,
          transport: "streamable-http",
          auth: "bearer",
          tokenSetupUrl: `${origin}/account`,
          tools: ["recommend_businesses", "search_businesses", "get_business", "research_business", "create_proposal", "generate_demo", "draft_outreach", "submit_business"],
        },
      ],
    },
    { headers: { "Cache-Control": "public, max-age=3600", "Access-Control-Allow-Origin": "*" } },
  );
}

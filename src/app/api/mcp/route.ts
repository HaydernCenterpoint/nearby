import { NextResponse } from "next/server";
import { handleMcpPayload } from "@/lib/mcp-server";
import { userIdForAgentToken } from "@/lib/mcp-store";

export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim() ?? null;
  const userId = await userIdForAgentToken(token);
  if (!userId) {
    return NextResponse.json({ error: "Invalid or missing agent token. Create one on your Nearby account page." }, { status: 401 });
  }
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 100_000) return NextResponse.json({ error: "Request too large." }, { status: 413 });
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 });
  }
  const result = await handleMcpPayload(payload, userId);
  if (result.status === 202) return new NextResponse(null, { status: 202 });
  return NextResponse.json(result.body, { status: result.status, headers: { "Cache-Control": "no-store" } });
}

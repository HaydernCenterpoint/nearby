import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { createAgentToken, listAgentTokens, revokeAgentToken } from "@/lib/mcp-store";

async function sessionUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

export async function GET() {
  const user = await sessionUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  return NextResponse.json({ tokens: await listAgentTokens(user.id) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const user = await sessionUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  let body: { label?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const created = await createAgentToken(user.id, body?.label);
  return NextResponse.json(created, { status: 201, headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request: Request) {
  const user = await sessionUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  let body: { id?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!(await revokeAgentToken(user.id, body?.id))) return NextResponse.json({ error: "Token not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}

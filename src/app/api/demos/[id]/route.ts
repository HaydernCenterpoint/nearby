import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { deleteDemo } from "@/lib/demo-store";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const deleted = await deleteDemo((await params).id, session.user.id);
    if (!deleted) return NextResponse.json({ error: "Demo not found." }, { status: 404 });
    return new NextResponse(null, { status: 204 });
  } catch (cause) {
    console.error("Could not delete demo", cause);
    return NextResponse.json({ error: "Couldn’t delete the demo. Try again." }, { status: 500 });
  }
}

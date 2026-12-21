import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { ConnectGuides } from "@/components/connect-guides";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Connect an AI agent | Nearby",
  description: "Add Nearby's live MCP server to Claude, Cursor, VS Code, or Codex in one step.",
};

export default function ConnectPage() {
  const origin = new URL(process.env.BETTER_AUTH_URL || "https://nearby.wilk-6dc.workers.dev").origin;
  const publicEndpoint = `${origin}/mcp`;
  const authEndpoint = `${origin}/api/mcp`;
  const skillUrl = `${origin}/nearby-skill.md`;

  return (
    <main className="min-h-dvh bg-mist text-ink">
      <Suspense fallback={<div className="h-20" />}><SiteHeader /></Suspense>
      <section className="mx-auto w-full max-w-[860px] px-5 pt-10 pb-24 md:px-10 md:pt-16">
        <div className="flex items-center gap-4">
          <img src="/nearby-logo.webp" alt="Nearby plugin logo" width={64} height={64} className="size-16 rounded-2xl object-contain shadow-sm" />
          <div>
            <p className="text-sm font-semibold text-moss">MCP plugin · No account required</p>
            <p className="text-xs text-muted">8 live tools · Growth Library + Analysis Workspace · Zero login</p>
          </div>
        </div>
        <h1 className="mt-4 font-display text-5xl leading-[0.98] font-semibold tracking-[-0.045em] md:text-6xl">
          Install Nearby in your AI agent
        </h1>
        <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-secondary">
          Give Claude, Cursor, VS Code, or Codex autonomous local business discovery, contact verification, live website research, and outreach drafting in one command. Zero account or API key needed.
        </p>

        <ConnectGuides publicEndpoint={publicEndpoint} authEndpoint={authEndpoint} skillUrl={skillUrl} />

        <section className="mt-8 rounded-2xl border hairline bg-white p-5 sm:p-6">
          <h2 className="font-display text-2xl font-semibold">Try asking your agent</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-secondary">
            <li>“Find the 5 best small businesses near me that need a website and explain why each is worth contacting.”</li>
            <li>“Find independent cafes near Đà Nẵng without a listed website and draft a respectful proposal for the top one.”</li>
            <li>“Search for bakeries in Kreuzberg, Berlin within 1 km and compare which ones already have websites.”</li>
            <li>“Research this business’s website to find their email, social profiles, and the best way to reach the owner.”</li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="/nearby-skill.md" download="SKILL.md" className="btn-primary min-h-11 px-4 text-sm">Download SKILL.md</a>
            <Link href="/map" className="btn-quiet min-h-11 px-4 text-sm">Open live map <ArrowRight size={18} aria-hidden="true" /></Link>
            <Link href="/library" className="btn-quiet min-h-11 px-4 text-sm">Growth library</Link>
            <Link href="/analyze" className="btn-quiet min-h-11 px-4 text-sm">Analysis workspace</Link>
            <Link href="/.well-known/mcp.json" className="btn-quiet min-h-11 px-4 text-sm">View mcp.json</Link>
            <Link href="/llms.txt" className="btn-quiet min-h-11 px-4 text-sm">View llms.txt</Link>
          </div>
        </section>
      </section>
    </main>
  );
}

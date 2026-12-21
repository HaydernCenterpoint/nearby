import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { SiteHeader } from "@/components/site-header";
import { AnalysisWorkspace } from "@/components/analysis-workspace";

export const metadata: Metadata = {
  title: "Analysis Workspace | Nearby",
  description: "Analyze a local business's scale, contact verification, AI growth opportunities, ad angles, and recommended website scope.",
};

type Search = Promise<Record<string, string | string[] | undefined>>;
const pick = (v: string | string[] | undefined) => (typeof v === "string" ? v.slice(0, 220) : "");

export default async function AnalyzePage({ searchParams }: { searchParams: Search }) {
  await connection();
  const params = await searchParams;
  const initial = {
    name: pick(params.name),
    category: pick(params.category),
    address: pick(params.address),
    website: pick(params.website),
    phone: pick(params.phone),
    email: pick(params.email),
    country: pick(params.country),
    playbook: pick(params.playbook),
  };

  return (
    <main className="min-h-dvh bg-mist text-ink">
      <Suspense fallback={<div className="h-20" />}><SiteHeader /></Suspense>
      <section className="mx-auto w-full max-w-[1180px] px-5 pt-8 pb-24 md:px-10 md:pt-12">
        <p className="text-sm font-semibold text-moss">Nearby Analysis Workspace · No login required</p>
        <h1 className="mt-1 font-display text-4xl leading-[1.02] font-semibold tracking-[-0.04em] md:text-5xl">
          Analyze a business before you build
        </h1>
        <p className="mt-3 max-w-[66ch] text-base leading-relaxed text-secondary">
          Inspect scale signals, contact validity, live website details, AI-era growth opportunities, local ad angles, and suggested project scopes — then copy an agent brief or outreach draft.
        </p>
        <div className="mt-7">
          <AnalysisWorkspace initial={initial} />
        </div>
      </section>
    </main>
  );
}


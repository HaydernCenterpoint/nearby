import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Books, Megaphone, Sparkle } from "@phosphor-icons/react/dist/ssr";
import { SiteHeader } from "@/components/site-header";
import { PLAYBOOKS } from "@/lib/playbooks";

export const metadata: Metadata = {
  title: "Growth library for small businesses | Nearby",
  description: "AI-era website blueprints, local ad angles, and scoping playbooks for six small-business models.",
};

export default function LibraryPage() {
  return (
    <main className="min-h-dvh bg-mist text-ink">
      <SiteHeader />
      <section className="mx-auto w-full max-w-[1180px] px-5 pt-10 pb-24 md:px-10 md:pt-14">
        <div className="max-w-[700px]">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-moss">
            <Books size={18} aria-hidden="true" />
            Nearby Library · AI-era playbooks
          </p>
          <h1 className="mt-2 font-display text-4xl leading-[1.02] font-semibold tracking-[-0.04em] md:text-6xl">
            Small-business growth library
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-secondary">
            Structured models for local businesses covering digital gaps, AI search visibility, local ad angles, and project scopes. Open any model inside the Analysis Workspace or import it directly into your AI agent via MCP.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/analyze" className="btn-primary min-h-11 px-5 text-sm">
              Open Analysis Workspace <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link href="/connect" className="btn-quiet min-h-11 px-5 text-sm">
              Connect AI plugin
            </Link>
          </div>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {PLAYBOOKS.map((book) => (
            <article key={book.id} className="ui-enter flex flex-col rounded-2xl border hairline bg-white p-6 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <h2 className="font-display text-2xl font-semibold tracking-tight">{book.label}</h2>
              <p className="mt-2 text-sm leading-relaxed text-secondary">{book.typicalScale}</p>

              <div className="mt-5 space-y-4 text-sm">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-moss">
                    <Sparkle size={14} weight="fill" aria-hidden="true" />
                    AI-era opportunities
                  </p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-secondary">
                    {book.aiOpportunities.slice(0, 2).map((item) => <li key={item}>{item}</li>)}
                  </ul>
                </div>

                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Megaphone size={14} aria-hidden="true" />
                    Local ad angle
                  </p>
                  <p className="mt-1 text-secondary">{book.adAngles[0]}</p>
                </div>

                <div className="rounded-xl bg-mist p-3">
                  <p className="text-xs font-semibold text-muted">Suggested starter scope</p>
                  <p className="mt-0.5 font-semibold text-ink">{book.scopeTiers[0].name}</p>
                  <p className="mt-0.5 text-xs text-secondary">{book.scopeTiers[0].deliverables.join(" · ")}</p>
                </div>
              </div>

              <div className="mt-auto pt-5">
                <Link
                  href={`/analyze?playbook=${book.id}&category=${encodeURIComponent(book.label)}`}
                  className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-moss underline-offset-4 hover:underline"
                >
                  Use in Analysis Workspace <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}


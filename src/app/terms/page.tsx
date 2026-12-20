import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Terms | Nearby",
  description: "Rules for using Nearby, public website previews, and AI agent integrations.",
};

export default function TermsPage() {
  const contactEmail = process.env.CONTACT_EMAIL?.trim() || "";
  return (
    <main className="min-h-dvh bg-mist text-ink">
      <Suspense fallback={<div className="h-20" />}><SiteHeader /></Suspense>
      <article className="mx-auto w-full max-w-[760px] px-5 pt-10 pb-24 md:px-10 md:pt-16">
        <p className="text-sm font-semibold text-moss">Legal</p>
        <h1 className="mt-2 font-display text-5xl leading-[0.98] font-semibold tracking-[-0.045em]">Terms of use</h1>
        <p className="mt-4 text-sm text-muted">Last updated: December 21, 2026</p>

        <div className="mt-10 space-y-8 text-base leading-relaxed text-secondary [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-ink [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
          <section className="space-y-3">
            <h2>Using Nearby</h2>
            <p>Nearby helps people discover local businesses, check public contact information, draft speculative website concepts, and connect AI agents through the Model Context Protocol (MCP). You agree to use it lawfully, respect rate limits, and avoid automated scraping or abusive traffic.</p>
          </section>

          <section className="space-y-3">
            <h2>Accuracy &amp; outreach</h2>
            <ul>
              <li>Listing data comes from OpenStreetMap, Google Places (when enabled), and community submissions. Always verify business details before contacting an owner.</li>
              <li>Demo pages are independent, speculative previews and must never be presented as an official site approved by the business.</li>
              <li>Nearby does not send emails or messages on your behalf. When you reach out from your own email app, you are responsible for complying with local anti-spam and privacy laws.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2>Community submissions &amp; agent tokens</h2>
            <p>Only submit accurate, public business information you have the right to share. Keep personal MCP agent tokens secret; actions taken with your token are attributed to your account. We may remove listings, revoke tokens, or restrict accounts that abuse the service.</p>
          </section>

          <section id="takedown" className="space-y-3">
            <h2>Reporting &amp; takedowns</h2>
            <p>If you own a business featured in a speculative preview page or community submission and want it removed, the creator can delete any demo from their <Link href="/account" className="font-semibold text-moss underline underline-offset-4">account page</Link>.{contactEmail ? <> You can also email <a href={`mailto:${contactEmail}`} className="font-semibold text-moss underline underline-offset-4">{contactEmail}</a> with the page link.</> : <> The site operator can set <code>CONTACT_EMAIL</code> to publish a direct takedown email address here.</>}</p>
          </section>

          <section className="space-y-3">
            <h2>No warranty</h2>
            <p>Nearby is provided as-is without warranties of availability, accuracy, or fitness for a particular purpose. See our <Link href="/privacy" className="font-semibold text-moss underline underline-offset-4">privacy policy</Link> for how data is handled.</p>
          </section>
        </div>
      </article>
    </main>
  );
}

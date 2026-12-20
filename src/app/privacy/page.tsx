import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Privacy | Nearby",
  description: "What Nearby stores, who processes it, and how to remove your data.",
};

export default function PrivacyPage() {
  const contactEmail = process.env.CONTACT_EMAIL?.trim() || "";
  return (
    <main className="min-h-dvh bg-mist text-ink">
      <Suspense fallback={<div className="h-20" />}><SiteHeader /></Suspense>
      <article className="mx-auto w-full max-w-[760px] px-5 pt-10 pb-24 md:px-10 md:pt-16">
        <p className="text-sm font-semibold text-moss">Legal</p>
        <h1 className="mt-2 font-display text-5xl leading-[0.98] font-semibold tracking-[-0.045em]">Privacy policy</h1>
        <p className="mt-4 text-sm text-muted">Last updated: December 21, 2026</p>

        <div className="mt-10 space-y-8 text-base leading-relaxed text-secondary [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-ink [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
          <section className="space-y-3">
            <h2>What we store</h2>
            <ul>
              <li><strong>Account details:</strong> your email address, name, verification status, and optional Google profile image when you sign in.</li>
              <li><strong>Sessions:</strong> a session token, expiry timestamp, IP address, and browser user agent so you stay signed in.</li>
              <li><strong>Community submissions:</strong> business name, category, coordinates, address, website, and phone you choose to publish.</li>
              <li><strong>Website demos:</strong> the generated preview content and the business facts used to create it, linked to your account.</li>
              <li><strong>Agent tokens:</strong> stored only as SHA-256 hashes along with a short prefix, label, creation date, and last-used date.</li>
              <li><strong>Rate limits and cache:</strong> short-lived, salted SHA-256 hashes of client IP addresses (never raw IPs in the rate-limit table) and cached public OpenStreetMap search results.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2>Services that process data</h2>
            <ul>
              <li><strong>Cloudflare Workers &amp; D1</strong> host the application and database.</li>
              <li><strong>Resend</strong> delivers one-time email sign-in codes when configured.</li>
              <li><strong>Google</strong> provides optional OAuth sign-in, Maps, and Places search when enabled.</li>
              <li><strong>OpenStreetMap / Nominatim / Overpass</strong> provide free map tiles, geocoding, and public business listings.</li>
              <li><strong>OpenAI</strong> generates speculative website demo copy when you request a demo (only the supplied business facts and your observation are sent).</li>
              <li><strong>Business websites</strong> are fetched on demand with an identifying user agent only when a signed-in user runs contact research.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2>Why we process it</h2>
            <p>We store this data only to run the service: authenticate your account, show local businesses, publish community listings, generate previews you ask for, prevent abuse, and keep external API usage within limits. We do not sell personal data or run third-party advertising trackers.</p>
          </section>

          <section className="space-y-3">
            <h2>Public previews &amp; deletion</h2>
            <p>Generated demo links at <code>/demo/[id]</code> are readable by anyone with the link so you can share them with business owners, and they include <code>noindex</code> headers to discourage search engine indexing. You can delete any demo or revoke any agent token from <Link href="/account" className="font-semibold text-moss underline underline-offset-4">your account page</Link>.</p>
            <p>Location searches in the browser round coordinates to three decimal places before contacting OpenStreetMap.</p>
          </section>

          <section className="space-y-3">
            <h2>Contact &amp; removal requests</h2>
            {contactEmail ? (
              <p>To request account deletion, data export, or removal of a listing or preview page, email <a href={`mailto:${contactEmail}`} className="font-semibold text-moss underline underline-offset-4">{contactEmail}</a>.</p>
            ) : (
              <p>To delete generated demos or revoke agent tokens, sign in to <Link href="/account" className="font-semibold text-moss underline underline-offset-4">your account</Link>. For business takedown requests, see the <Link href="/terms#takedown" className="font-semibold text-moss underline underline-offset-4">takedown section of our Terms</Link>. The site operator can set <code>CONTACT_EMAIL</code> to publish a direct contact address here.</p>
            )}
          </section>
        </div>
      </article>
    </main>
  );
}

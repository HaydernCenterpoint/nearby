"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, ArrowSquareOut, Check, CheckCircle, CircleNotch, ClipboardText, Copy,
  EnvelopeSimple, MagnifyingGlass, Megaphone, Printer, Sparkle, WarningCircle,
} from "@phosphor-icons/react";
import { AnimatedSelect } from "@/components/ui/animated-select";
import { PLAYBOOKS, analyzeBusiness, matchPlaybook, type PlaybookId } from "@/lib/playbooks";
import type { ResearchReport } from "@/lib/research";

type InitialValues = {
  name: string;
  category: string;
  address: string;
  website: string;
  phone: string;
  email: string;
  country: string;
  playbook?: string;
};

const field = "mt-1.5 block min-h-10 w-full rounded-lg border border-ink/20 bg-white px-3 text-sm text-ink placeholder:text-muted focus:border-moss focus:outline-none focus:ring-2 focus:ring-moss/15";

export function AnalysisWorkspace({ initial }: { initial: InitialValues }) {
  const [name, setName] = useState(initial.name);
  const [category, setCategory] = useState(initial.category);
  const [address, setAddress] = useState(initial.address);
  const [website, setWebsite] = useState(initial.website);
  const [phone, setPhone] = useState(initial.phone);
  const [email, setEmail] = useState(initial.email);
  const [country, setCountry] = useState(initial.country);
  const [playbookId, setPlaybookId] = useState<PlaybookId>(() => {
    const valid = PLAYBOOKS.find((p) => p.id === initial.playbook);
    return valid ? valid.id : matchPlaybook(initial.category).id;
  });
  const [report, setReport] = useState<ResearchReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  const safeName = name.trim() || "Local Business";
  const analysis = analyzeBusiness(
    {
      name: safeName,
      category: category.trim() || "Local business",
      address: address.trim() || "Address not provided",
      website: website.trim() || null,
      phone: phone.trim() || null,
      email: email.trim() || null,
      country: country.trim() || null,
      socials: report?.socials.map((s) => ({ platform: s.platform, url: s.url })),
      hours: [],
    },
    report,
    playbookId,
  );

  async function scanWebsite() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: "analyze-target",
          name: safeName,
          category: category.trim() || "Local business",
          address: address.trim() || "Address not provided",
          lat: 0,
          lng: 0,
          website: website.trim() || null,
          phone: phone.trim() || null,
          email: email.trim() || null,
          country: country.trim() || null,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not inspect this website right now.");
        return;
      }
      setReport(data.report);
      if (data.report.emails[0]?.value && !email.trim()) setEmail(data.report.emails[0].value);
      if (data.report.phones[0]?.value && !phone.trim()) setPhone(data.report.phones[0].value);
    } catch {
      setError("Could not reach Nearby. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function copy(id: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(id);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setError("Copy failed. Please copy the text manually.");
    }
  }

  const mailto = `mailto:${analysis.recommendedChannel === "email" && analysis.recommendedRecipient ? analysis.recommendedRecipient : ""}?subject=${encodeURIComponent(analysis.outreachSubject)}&body=${encodeURIComponent(analysis.outreachBody)}`;
  const priorityTone = analysis.priorityLevel === "high"
    ? "bg-forest text-white"
    : analysis.priorityLevel === "medium"
      ? "bg-missing text-ink"
      : "bg-sage text-forest";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-3">
          <Link href="/map" className="btn-quiet min-h-10 px-3.5 text-sm">
            <ArrowLeft size={16} aria-hidden="true" />
            Map
          </Link>
          <Link href="/library" className="text-sm font-semibold text-moss underline-offset-4 hover:underline">
            Browse all 6 playbooks
          </Link>
        </div>
        <button type="button" onClick={() => window.print()} className="btn-quiet min-h-10 px-3.5 text-sm">
          <Printer size={16} aria-hidden="true" />
          Print / Save PDF
        </button>
      </div>

      <section className="rounded-2xl border hairline bg-white p-5 sm:p-6 print:hidden">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-semibold text-secondary">
            Business name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Corner Cafe" className={field} />
          </label>
          <label className="text-xs font-semibold text-secondary">
            Category
            <input
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPlaybookId(matchPlaybook(e.target.value).id);
              }}
              placeholder="Cafe, Restaurant, Salon…"
              className={field}
            />
          </label>
          <label className="text-xs font-semibold text-secondary">
            Website URL
            <input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://…" className={field} />
          </label>
          <div className="text-xs font-semibold text-secondary">
            <span>Growth playbook</span>
            <AnimatedSelect
              ariaLabel="Growth playbook"
              value={playbookId}
              fullWidth
              className="mt-1.5"
              buttonClassName="min-h-10 text-sm font-normal"
              options={PLAYBOOKS.map((book) => ({ value: book.id, label: book.label }))}
              onChange={(next) => setPlaybookId(next as PlaybookId)}
            />
          </div>
          <label className="text-xs font-semibold text-secondary">
            Address
            <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, city" className={field} />
          </label>
          <label className="text-xs font-semibold text-secondary">
            Phone
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+84 / +44…" className={field} />
          </label>
          <label className="text-xs font-semibold text-secondary">
            Email
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="owner@shop.com" className={field} />
          </label>
          <label className="text-xs font-semibold text-secondary">
            Country
            <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Vietnam, UK…" className={field} />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={scanWebsite} disabled={busy} className="btn-primary min-h-10 px-5 text-sm disabled:opacity-60">
            {busy ? <CircleNotch size={17} className="animate-spin" aria-hidden="true" /> : <MagnifyingGlass size={17} aria-hidden="true" />}
            {busy ? "Scanning website…" : "Run live contact & site scan"}
          </button>
          <span className="text-xs text-muted">No login required · Rate limited per IP · SSRF-safe public site inspection</span>
        </div>
        {error && <p role="alert" className="mt-3 text-sm font-medium text-red-700">{error}</p>}
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        <article className="panel-reveal rounded-2xl border hairline bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-muted">Scale &amp; priority</p>
              <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight">{analysis.businessName}</h2>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${priorityTone}`}>
              {analysis.priorityLevel} priority
            </span>
          </div>
          <p className="mt-3 text-sm font-semibold text-forest">{analysis.scaleLabel}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">{analysis.scaleNote}</p>
          <p className="mt-3 text-sm leading-relaxed text-secondary">{analysis.prioritySummary}</p>
        </article>

        <article className="panel-reveal rounded-2xl border hairline bg-white p-5 sm:p-6">
          <p className="text-xs font-semibold text-muted">Contact verification</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            {[
              { ok: analysis.verification.hasWebsite, text: analysis.verification.hasWebsite ? analysis.verification.websiteHost : "No website listed" },
              { ok: analysis.verification.emailValid, text: analysis.verification.emailValid ? "Valid email" : "Email missing" },
              { ok: analysis.verification.phoneValid, text: analysis.verification.phoneValid ? "Valid phone" : "Phone missing" },
              { ok: Boolean(analysis.verification.country), text: analysis.verification.country ?? "Country unknown" },
              { ok: analysis.verification.socialsCount > 0, text: `${analysis.verification.socialsCount} social link${analysis.verification.socialsCount === 1 ? "" : "s"}` },
              { ok: analysis.verification.readiness === "ready", text: `Readiness: ${analysis.verification.readiness}` },
            ].map((item) => (
              <span key={item.text} className={`inline-flex items-center gap-1.5 rounded-lg bg-mist px-2.5 py-2 font-medium ${item.ok ? "text-forest" : "text-[#855413]"}`}>
                {item.ok ? <CheckCircle size={14} weight="fill" aria-hidden="true" /> : <WarningCircle size={14} weight="fill" aria-hidden="true" />}
                <span className="truncate">{item.text}</span>
              </span>
            ))}
          </div>
          {report && (
            <div className="mt-4 space-y-1.5 border-t border-ink/10 pt-3 text-xs text-secondary">
              {report.title && <p><strong className="text-ink">Site title:</strong> {report.title}</p>}
              {report.socials.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {report.socials.map((s) => (
                    <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 rounded-md bg-sage px-2 py-0.5 font-semibold text-forest hover:underline">
                      {s.platform}<ArrowSquareOut size={12} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              )}
              {report.warnings.map((w) => <p key={w} className="text-muted">{w}</p>)}
            </div>
          )}
        </article>

        <article className="panel-reveal rounded-2xl border hairline bg-white p-5 sm:p-6">
          <p className="text-xs font-semibold text-muted">Matched playbook</p>
          <h3 className="mt-1 font-display text-xl font-semibold">{analysis.playbook.label}</h3>
          <p className="mt-2 text-xs font-semibold text-moss">Recommended scope</p>
          <p className="mt-0.5 text-sm font-semibold text-ink">{analysis.recommendedScope.name}</p>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-secondary">
            {analysis.recommendedScope.deliverables.map((d) => <li key={d}>{d}</li>)}
          </ul>
          <p className="mt-3 text-xs text-muted">Best channel: <strong className="capitalize text-ink">{analysis.recommendedChannel.replace("_", " ")}</strong>{analysis.recommendedRecipient ? ` (${analysis.recommendedRecipient})` : ""}</p>
        </article>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <article className="rounded-2xl border hairline bg-white p-5 sm:p-6">
          <h3 className="inline-flex items-center gap-2 font-display text-xl font-semibold">
            <Sparkle size={18} weight="fill" className="text-moss" aria-hidden="true" />
            AI-era growth opportunities
          </h3>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-secondary">
            {analysis.playbook.aiOpportunities.map((item) => <li key={item}>{item}</li>)}
          </ul>
          <h4 className="mt-5 text-sm font-semibold text-ink">Website blueprint</h4>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-secondary">
            {analysis.playbook.websiteBlueprint.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </article>

        <article className="rounded-2xl border hairline bg-white p-5 sm:p-6">
          <h3 className="inline-flex items-center gap-2 font-display text-xl font-semibold">
            <Megaphone size={18} className="text-moss" aria-hidden="true" />
            Local advertising angles &amp; discovery
          </h3>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-secondary">
            {analysis.playbook.adAngles.map((item) => <li key={item}>{item}</li>)}
          </ul>
          <h4 className="mt-5 text-sm font-semibold text-ink">Questions to confirm with the owner</h4>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-secondary">
            {analysis.playbook.diagnosticQuestions.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </article>
      </div>

      <section className="rounded-2xl border hairline bg-white p-5 sm:p-6">
        <h3 className="font-display text-xl font-semibold">Scope options (pricing guide hypotheses)</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {analysis.playbook.scopeTiers.map((tier) => {
            const active = tier.name === analysis.recommendedScope.name;
            return (
              <div key={tier.name} className={`rounded-xl border p-4 ${active ? "border-moss bg-sage/60" : "border-ink/10 bg-mist/60"}`}>
                <p className="text-xs font-semibold text-moss">{active ? "Recommended fit" : tier.fit}</p>
                <p className="mt-1 font-display text-lg font-semibold text-ink">{tier.name}</p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-secondary">
                  {tier.deliverables.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-2 print:hidden">
        <article className="rounded-2xl border hairline bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-xl font-semibold">AI agent build brief</h3>
              <p className="mt-1 text-xs text-secondary">Paste into Claude or Codex to generate a tailored concept site using verified facts only.</p>
            </div>
            <button type="button" onClick={() => copy("brief", analysis.agentBrief)} className="btn-quiet min-h-9 shrink-0 px-3 text-xs">
              {copied === "brief" ? <Check size={15} aria-hidden="true" /> : <ClipboardText size={15} aria-hidden="true" />}
              {copied === "brief" ? "Copied" : "Copy brief"}
            </button>
          </div>
          <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-xl bg-mist p-4 font-mono text-xs leading-relaxed text-ink">{analysis.agentBrief}</pre>
        </article>

        <article className="rounded-2xl border hairline bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-xl font-semibold">Owner outreach draft</h3>
              <p className="mt-1 text-xs text-secondary">Review carefully and send from your own mail or chat app.</p>
            </div>
            <button type="button" onClick={() => copy("outreach", analysis.outreachBody)} className="btn-quiet min-h-9 shrink-0 px-3 text-xs">
              {copied === "outreach" ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              {copied === "outreach" ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="mt-3 text-xs font-semibold text-ink">Subject: {analysis.outreachSubject}</p>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded-xl bg-mist p-4 font-sans text-xs leading-relaxed text-ink">{analysis.outreachBody}</pre>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={mailto} className="btn-primary min-h-10 px-4 text-sm">
              <EnvelopeSimple size={17} aria-hidden="true" />
              Open email app
            </a>
          </div>
        </article>
      </section>
    </div>
  );
}


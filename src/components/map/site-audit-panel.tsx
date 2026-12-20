"use client";

import { useState } from "react";
import { ArrowSquareOut, Check, CircleNotch, MagnifyingGlass } from "@phosphor-icons/react";
import { useEdition } from "@/components/edition";
import type { AuditFinding, SiteAudit } from "@/lib/site-audit";

type Props = {
  website: string;
  onApply: (finding: AuditFinding) => void;
};

export function SiteAuditPanel({ website, onApply }: Props) {
  const { t } = useEdition();
  const [audit, setAudit] = useState<SiteAudit | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [applied, setApplied] = useState<string | null>(null);

  async function runAudit() {
    setLoading(true);
    setError("");
    setAudit(null);
    setApplied(null);
    try {
      const response = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: website }),
      });
      const data = await response.json() as { audit?: SiteAudit; error?: string };
      if (!response.ok || !data.audit) {
        setError(data.error || t("The site could not be audited. Review it manually below.", "Die Website konnte nicht geprüft werden. Prüfe sie unten manuell."));
        return;
      }
      setAudit(data.audit);
    } catch {
      setError(t("Couldn’t reach Nearby. Check your connection and try again.", "Nearby ist nicht erreichbar. Prüfe deine Verbindung und versuche es erneut."));
    } finally {
      setLoading(false);
    }
  }

  function apply(finding: AuditFinding) {
    onApply(finding);
    setApplied(finding.id);
  }

  return (
    <section aria-labelledby="site-audit-heading" className="mt-4 rounded-xl border border-ink/15 bg-mist/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 id="site-audit-heading" className="text-sm font-semibold">{t("Evidence-backed site audit", "Website-Prüfung mit Belegen")}</h4>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-secondary">{t("Check one public HTML page. Facts stay separate from suggestions; no cookies or credentials are sent.", "Prüfe eine öffentliche HTML-Seite. Fakten und Vorschläge bleiben getrennt; es werden keine Cookies oder Zugangsdaten gesendet.")}</p>
        </div>
        <button type="button" disabled={loading} onClick={runAudit} className="btn-quiet min-h-10 shrink-0 bg-white px-3 text-sm disabled:opacity-60">
          {loading ? <CircleNotch size={17} className="animate-spin" aria-hidden="true" /> : <MagnifyingGlass size={17} aria-hidden="true" />}
          {loading ? t("Auditing…", "Wird geprüft…") : audit ? t("Audit again", "Erneut prüfen") : t("Audit site", "Website prüfen")}
        </button>
      </div>
      {error && <p role="alert" className="mt-3 rounded-lg bg-sand px-3 py-2 text-sm leading-relaxed">{error}</p>}
      {audit && (
        <div className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <a href={audit.finalUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex min-w-0 items-center gap-1 font-medium text-moss hover:underline">
              <span className="truncate">{audit.finalUrl}</span><ArrowSquareOut size={14} className="shrink-0" aria-hidden="true" />
            </a>
            <span>{new Date(audit.fetchedAt).toLocaleString()} · {audit.bytes.toLocaleString()} {t("bytes", "Bytes")}{audit.truncated ? ` · ${t("capped", "gekürzt")}` : ""}</span>
          </div>
          {audit.truncated && <p className="mt-2 text-xs leading-relaxed text-muted">{t("The response reached the safety limit. Missing-item checks apply only to the fetched portion.", "Die Antwort erreichte das Sicherheitslimit. Prüfungen auf fehlende Elemente beziehen sich nur auf den abgerufenen Teil.")}</p>}
          <ul className="mt-3 space-y-3">
            {audit.findings.map((finding) => (
              <li key={finding.id} className="rounded-lg border border-ink/10 bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h5 className="text-sm font-semibold">{finding.title}</h5>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${finding.status === "good" ? "bg-sage text-forest" : "bg-sand text-[#855413]"}`}>
                    {finding.status === "good" ? t("Observed", "Beobachtet") : t("Opportunity", "Potenzial")}
                  </span>
                </div>
                <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-muted">{t("Observed fact", "Beobachteter Fakt")}</p>
                <p className="mt-1 text-sm leading-relaxed">{finding.observed}</p>
                <blockquote className="mt-2 wrap-anywhere rounded-md bg-mist px-3 py-2 font-mono text-xs leading-relaxed text-secondary">{finding.evidence}</blockquote>
                <a href={finding.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-moss hover:underline">
                  {t("Source page", "Quellseite")}<ArrowSquareOut size={13} aria-hidden="true" />
                </a>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">{t("Suggested improvement", "Verbesserungsvorschlag")}</p>
                <p className="mt-1 text-sm leading-relaxed">{finding.suggestion}</p>
                {finding.status === "opportunity" && (
                  <button type="button" onClick={() => apply(finding)} className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-moss hover:bg-mist">
                    {applied === finding.id ? <Check size={16} aria-hidden="true" /> : null}
                    {applied === finding.id ? t("Added to proposal", "Zum Angebot hinzugefügt") : t("Use in proposal", "Im Angebot verwenden")}
                  </button>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-muted">{t("Static HTML can miss content added by JavaScript. Confirm important details with the owner before presenting them as fact.", "Statisches HTML kann durch JavaScript ergänzte Inhalte übersehen. Bestätige wichtige Angaben beim Inhaber, bevor du sie als Fakten darstellst.")}</p>
        </div>
      )}
    </section>
  );
}

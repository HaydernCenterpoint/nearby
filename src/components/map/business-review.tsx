import { useEdition } from "@/components/edition";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowSquareOut, CheckCircle, CircleNotch, ClipboardText, Copy, EnvelopeSimple, Globe, MagnifyingGlass, MapPin, Phone, Printer, Sparkle, WarningCircle, X } from "@phosphor-icons/react";
import { AnimatedSelect } from "@/components/ui/animated-select";
import { initialDraft, ownerMessage, projectBrief, type Draft } from "@/lib/proposal";
import { DEMO_LANGUAGE_NAMES, DEMO_LANGUAGES, editionLanguage, type DemoLanguage } from "@/lib/demo-copy";
import { categoryName, verifyBusiness, type Place } from "@/lib/places";
import { buildAnalysisUrl } from "@/lib/playbooks";
import type { ResearchReport } from "@/lib/research";

export type { Draft } from "@/lib/proposal";

type Props = {
  place: Place;
  draft?: Draft;
  onChange: (draft: Draft) => void;
  onClose: () => void;
};

const field = "mt-2 block w-full resize-y rounded-lg border border-ink/20 bg-white p-3 text-base leading-relaxed font-normal text-ink placeholder:text-muted sm:text-sm";

export function BusinessReview({ place, draft: savedDraft, onChange, onClose }: Props) {
  const { t, de, edition } = useEdition();
  const draft = savedDraft ?? initialDraft(place, de);
  const dialog = useRef<HTMLDialogElement>(null);
  const [feedback, setFeedback] = useState("");
  const [manualCopy, setManualCopy] = useState("");
  const [demo, setDemo] = useState<{ id: string; emailSubject: string; emailBody: string } | null>(null);
  const [generating, setGenerating] = useState(false);
  const [demoError, setDemoError] = useState("");
  const [signInRequired, setSignInRequired] = useState(false);
  const [language, setLanguage] = useState<DemoLanguage>(() => editionLanguage(edition));
  const [research, setResearch] = useState<ResearchReport | null>(null);
  const [researching, setResearching] = useState(false);
  const [researchError, setResearchError] = useState("");
  const [researchNeedsSignIn, setResearchNeedsSignIn] = useState(false);
  const recipientEmail = place.email || research?.emails[0]?.value || "";
  const analysisHref = buildAnalysisUrl("", {
    name: place.name,
    category: place.category,
    address: place.address,
    website: place.website,
    phone: place.phone || research?.phones[0]?.value || null,
    email: recipientEmail || null,
    country: place.country,
  });
  const verification = verifyBusiness({
    website: place.website,
    email: recipientEmail || null,
    phone: place.phone || research?.phones[0]?.value || null,
    country: place.country,
    socials: [...(place.socials ?? []), ...(research?.socials ?? [])],
    hours: place.hours,
    address: place.address,
  });
  const suggested = ownerMessage(place, draft, de);
  const message = draft.message ?? suggested;
  const subject = t(`A website idea for ${place.name}`, `Eine Website-Idee für ${place.name}`);
  const email = `mailto:${recipientEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  const demoMessage = demo ? `${demo.emailBody}\n\nOpen the preview: ${typeof window === "undefined" ? "/demo/" : window.location.origin + "/demo/"}${demo.id}` : "";
  const demoEmail = demo ? `mailto:${recipientEmail}?subject=${encodeURIComponent(demo.emailSubject)}&body=${encodeURIComponent(demoMessage)}` : email;

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  function edit(changes: Partial<Draft>) {
    setFeedback("");
    setManualCopy("");
    onChange({ ...draft, ...changes });
  }

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setManualCopy("");
      setFeedback(t(`${label} copied.`, label === "Brief" ? "Briefing kopiert." : "Nachricht kopiert."));
    } catch {
      setManualCopy(value);
      setFeedback(t("Select the text below and copy it manually.", "Markiere und kopiere den folgenden Text manuell."));
    }
  }

  async function runResearch() {
    setResearching(true);
    setResearchError("");
    setResearchNeedsSignIn(false);
    try {
      const response = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(place),
      });
      const data = await response.json();
      if (!response.ok) {
        setResearchNeedsSignIn(response.status === 401);
        setResearchError(data.error || "Couldn’t research this business.");
        return;
      }
      setResearch(data.report);
    } catch {
      setResearchError("Couldn’t reach Nearby. Check your connection and try again.");
    } finally {
      setResearching(false);
    }
  }

  async function generateDemo() {
    setGenerating(true);
    setDemoError("");
    setSignInRequired(false);
    try {
      const response = await fetch("/api/demos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...place, note: draft.note, language }) });
      const data = await response.json();
      if (!response.ok) {
        setSignInRequired(response.status === 401);
        setDemoError(data.error || "Couldn’t generate the demo. Try again.");
        return;
      }
      setDemo({ id: data.demo.id, emailSubject: data.demo.demo.emailSubject, emailBody: data.demo.demo.emailBody });
    } catch {
      setDemoError("Couldn’t reach Nearby. Check your connection and try again.");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <dialog ref={dialog} onCancel={onClose} aria-labelledby="business-name"
      className="business-review fixed inset-0 m-auto max-h-[92dvh] w-[min(940px,95vw)] max-w-none overflow-y-auto overscroll-contain rounded-2xl bg-white text-ink shadow-lg backdrop:bg-ink/40">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-ink/10 bg-white px-5 py-4 sm:px-7 print:hidden">
        <div className="min-w-0">
          <p className="text-sm text-moss">{categoryName(place.category, de)}</p>
          <h2 id="business-name" className="font-display text-2xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-3xl">{place.name}</h2>
          {place.source === "community" && <p className="mt-1 text-xs font-medium text-muted">{t("Community submitted", "Von der Community eingetragen")}</p>}
        </div>
        <button type="button" aria-label={t("Close business details", "Details schließen")} onClick={onClose} className="grid size-10 shrink-0 place-items-center rounded-lg bg-mist hover:bg-sage"><X size={18} /></button>
      </div>
      <div className="grid md:grid-cols-2 print:hidden">
        <div className="min-w-0 p-5 sm:p-6">
          <div className="flex flex-col items-start gap-2 border-b border-ink/10 pb-5 text-sm text-moss [&_a]:inline-flex [&_a]:min-h-7 [&_a]:items-center [&_a]:gap-2 [&_a]:font-medium [&_a]:hover:underline [&_svg]:shrink-0">
            <a href={place.mapsUrl} target="_blank" rel="noopener noreferrer" className="wrap-anywhere">
              <MapPin size={18} aria-hidden="true" />{place.address === "Address not provided" ? t("View map listing", "Karteneintrag öffnen") : place.address}<ArrowSquareOut size={18} aria-hidden="true" />
            </a>
            {place.website ? (
              <a href={place.website} target="_blank" rel="noopener noreferrer nofollow" className="wrap-anywhere">
                <Globe size={18} aria-hidden="true" />{new URL(place.website).hostname.replace(/^www\./, "")}<ArrowSquareOut size={18} aria-hidden="true" />
              </a>
            ) : <span className="inline-flex items-center gap-2 text-[#855413]"><Globe size={18} aria-hidden="true" />{t("No website listed", "Keine Website angegeben")}</span>}
            {place.phone && <a href={`tel:${place.phone.replace(/[^+\d]/g, "")}`}><Phone size={18} aria-hidden="true" />{place.phone}</a>}
            {place.email && <span className="flex items-center gap-2 wrap-anywhere"><EnvelopeSimple size={18} aria-hidden="true" />{place.email}</span>}
            {place.socials && place.socials.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {place.socials.map((item) => (
                  <a key={item.url} href={item.url} target="_blank" rel="noopener noreferrer nofollow" className="rounded-md bg-mist px-2 py-0.5 text-xs font-semibold text-moss hover:bg-sage">
                    {item.platform}
                  </a>
                ))}
              </div>
            )}
            {place.hours.length > 0 && <details className="w-full text-secondary"><summary className="cursor-pointer py-1">{t("Opening hours", "Öffnungszeiten")}</summary>{place.hours.map((line) => <p key={line} className="mt-1 wrap-anywhere">{line}</p>)}</details>}
            <div className="panel-reveal mt-1 grid w-full grid-cols-2 gap-1.5 rounded-xl border border-ink/10 bg-mist/60 p-2.5 text-xs">
              {[
                { ok: verification.hasWebsite, label: verification.hasWebsite ? t("Website listed", "Website vorhanden") : t("No website", "Keine Website") },
                { ok: verification.emailValid, label: verification.emailValid ? t("Valid email", "E-Mail gültig") : t("Email missing", "Keine E-Mail") },
                { ok: verification.phoneValid, label: verification.phoneValid ? t("Valid phone", "Telefon gültig") : t("Phone missing", "Kein Telefon") },
                { ok: Boolean(verification.country), label: verification.country ?? t("Country unknown", "Land unbekannt") },
              ].map((item) => (
                <span key={item.label} className={`inline-flex items-center gap-1.5 font-medium ${item.ok ? "text-forest" : "text-[#855413]"}`}>
                  {item.ok ? <CheckCircle size={14} weight="fill" aria-hidden="true" /> : <WarningCircle size={14} weight="fill" aria-hidden="true" />}
                  <span className="truncate">{item.label}</span>
                </span>
              ))}
            </div>
            <button type="button" onClick={runResearch} disabled={researching} className="mt-2 inline-flex min-h-9 items-center gap-2 rounded-lg bg-mist px-3 text-xs font-semibold text-moss hover:bg-sage disabled:opacity-60">
              {researching ? <CircleNotch size={16} className="animate-spin" aria-hidden="true" /> : <MagnifyingGlass size={16} aria-hidden="true" />}
              {researching ? t("Checking website & contacts…", "Prüfe Website & Kontakte…") : t("Find contacts & social links", "Kontakte & Social Links finden")}
            </button>
            <Link href={analysisHref} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-moss underline-offset-4 hover:underline">
              {t("Open full Analysis Workspace", "Analyse-Arbeitsbereich öffnen")}<ArrowSquareOut size={14} aria-hidden="true" />
            </Link>
            {researchNeedsSignIn ? (
              <p role="alert" className="mt-1 text-xs text-red-700">{researchError}</p>
            ) : researchError ? (
              <p role="alert" className="mt-1 text-xs text-red-700">{researchError}</p>
            ) : null}
            {research && (
              <div className="panel-reveal mt-2 w-full rounded-xl bg-mist p-3 text-xs leading-relaxed text-secondary">
                <p className="font-semibold text-ink">{t("Recommended channel:", "Empfohlener Kanal:")} <span className="capitalize">{research.recommendedChannel.replace("_", " ")}</span></p>
                {research.summary && <p className="mt-1">{research.summary}</p>}
                {research.emails.length > 0 && <p className="mt-1.5 wrap-anywhere"><strong className="text-ink">Email:</strong> {research.emails.map((item) => item.value).join(", ")}</p>}
                {research.phones.length > 0 && <p className="mt-1 wrap-anywhere"><strong className="text-ink">{t("Phone:", "Telefon:")}</strong> {research.phones.map((item) => item.value).join(", ")}</p>}
                {research.contactPages.length > 0 && (
                  <p className="mt-1 wrap-anywhere"><strong className="text-ink">{t("Contact page:", "Kontaktseite:")}</strong> <a href={research.contactPages[0].value} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-moss underline underline-offset-2">{research.contactPages[0].value}</a></p>
                )}
                {research.socials.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {research.socials.map((item) => (
                      <a key={item.url} href={item.url} target="_blank" rel="noopener noreferrer nofollow" className="rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-moss underline-offset-2 hover:underline">
                        {item.platform}
                      </a>
                    ))}
                  </div>
                )}
                {research.warnings.map((warning) => <p key={warning} className="mt-1 text-muted">{warning}</p>)}
              </div>
            )}
          </div>
          <h3 className="mt-5 font-display text-xl font-semibold tracking-tight">{place.website ? t("Review the website", "Website prüfen") : t("Plan a first website", "Erste Website planen")}</h3>
          <p className="mt-1 text-sm leading-relaxed text-secondary">
            {place.website ? t("Open the site above. How easily can a customer find what they need on a phone?", "Öffne die Website. Wie leicht finden Kunden auf dem Handy, was sie suchen?") : t("Check whether they have a site elsewhere. Which customer question could a page answer?", "Prüfe, ob bereits eine Website existiert. Welche Kundenfrage könnte die Seite beantworten?")}
          </p>
          <label className="mt-4 block text-sm font-semibold">{t("Your observation", "Deine Beobachtung")} <span className="font-normal text-muted">(optional)</span>
            <textarea value={draft.note} onChange={(e) => edit({ note: e.target.value })} maxLength={450} rows={2} className={field} placeholder={t("Write one sentence for the owner…", "Schreib einen Satz für den Inhaber…")} />
          </label>
          <label className="mt-4 block text-sm font-semibold">{t("Suggested improvement", "Verbesserungsvorschlag")}
            <textarea value={draft.idea} onChange={(e) => edit({ idea: e.target.value })} maxLength={700} rows={4} className={field} />
          </label>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" disabled={generating || Boolean(demo)} className="btn-primary min-h-11 px-4 text-sm disabled:opacity-60" onClick={generateDemo}>
              {generating ? <CircleNotch size={18} className="animate-spin" aria-hidden="true" /> : <Sparkle size={18} aria-hidden="true" />}
              {generating ? t("Generating with AI…", "KI erstellt Entwurf…") : demo ? t("Demo ready", "Entwurf bereit") : t("Generate a website demo", "Website-Entwurf erstellen")}
            </button>
            <button type="button" className="btn-quiet min-h-11 px-4 text-sm" onClick={() => copy(projectBrief(place, draft, de), "Brief")}><ClipboardText size={18} aria-hidden="true" />{t("Copy brief", "Briefing kopieren")}</button>
            <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-moss hover:bg-mist disabled:opacity-50" disabled={!draft.idea.trim()} onClick={() => window.print()}><Printer size={18} aria-hidden="true" />{t("Print proposal", "Angebot drucken")}</button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm font-semibold">
            <span>{t("Demo language", "Sprache des Entwurfs")}</span>
            <AnimatedSelect
              ariaLabel={t("Demo language", "Sprache des Entwurfs")}
              value={language}
              direction="up"
              disabled={generating || Boolean(demo)}
              buttonClassName="min-h-10 font-normal"
              options={DEMO_LANGUAGES.map((code) => ({ value: code, label: DEMO_LANGUAGE_NAMES[code] }))}
              onChange={(next) => setLanguage(next as DemoLanguage)}
            />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted">{t("Paste the brief into chat for a tailored homepage concept.", "Füge das Briefing für einen individuellen Entwurf in den Chat ein.")}</p>
          {signInRequired
            ? <p role="alert" className="mt-3 rounded-lg bg-sand px-3 py-2 text-sm">{t("Sign in to generate a website demo.", "Melde dich an, um einen Website-Entwurf zu erstellen.")} <Link href="/sign-in?next=/map" className="font-semibold text-moss underline underline-offset-4">{t("Sign in", "Anmelden")}</Link></p>
            : demoError && <p role="alert" className="mt-3 rounded-lg bg-sand px-3 py-2 text-sm">{demoError === "AI demo generation is not configured. Add OPENAI_API_KEY on the server." ? t("AI demo generation isn’t connected on this deployment yet. The server needs an OPENAI_API_KEY.", "Die KI-Demo ist in dieser Bereitstellung noch nicht verbunden. Auf dem Server fehlt ein OPENAI_API_KEY.") : demoError}</p>}
          {demo && <div role="status" className="panel-reveal mt-4 rounded-xl border border-moss/25 bg-sage p-4"><p className="text-sm font-semibold">Your demo is ready.</p><p className="mt-1 text-xs leading-relaxed text-secondary">Open the public preview, then use the email on the right to introduce it to the owner.</p><a href={`/demo/${demo.id}`} target="_blank" rel="noreferrer" className="btn-primary mt-3 min-h-10 px-4 text-sm"><ArrowSquareOut size={18} aria-hidden="true" />Open website demo</a></div>}
        </div>
        <div className="min-w-0 bg-mist p-5 sm:p-6">
          <label htmlFor="message" className="font-display text-xl font-semibold tracking-tight">{t("Message to the owner", "Nachricht an den Inhaber")}</label>
          <p className="mt-1 text-sm leading-relaxed text-secondary">{t("Personalize your introduction and add a preview link if you have one.", "Passe die Einleitung an und füge gegebenenfalls einen Link zur Vorschau hinzu.")}</p>
          <textarea id="message" className={`${field} mt-4 min-h-72`} rows={13} maxLength={2000} value={message} onChange={(e) => edit({ message: e.target.value })} />
          {draft.message !== undefined && draft.message !== suggested && (
            <button type="button" className="mt-2 text-sm font-semibold text-moss underline underline-offset-4" onClick={() => edit({ message: undefined })}>{t("Replace with the latest suggestion", "Aktuellen Vorschlag übernehmen")}</button>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button type="button" disabled={!(demo ? demoMessage : message).trim()} className="btn-primary min-h-11 px-4 text-sm disabled:opacity-50" onClick={() => copy(demo ? demoMessage : message, "Message")}><Copy size={18} aria-hidden="true" />{t("Copy message", "Nachricht kopieren")}</button>
            {(demo ? demoMessage : message).trim() && <a href={demoEmail} className="btn-quiet min-h-11 px-4 text-sm"><EnvelopeSimple size={18} aria-hidden="true" />{t("Open email app", "E-Mail-App öffnen")}</a>}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted">{!recipientEmail && t("Add the recipient in your email app. ", "Füge den Empfänger in deiner E-Mail-App hinzu. ")}{t("Drafts last until you leave this map.", "Entwürfe bleiben erhalten, bis du die Karte verlässt.")}</p>
        </div>
      </div>
      <div role="status" className="notice-reveal sticky bottom-0 bg-forest px-5 py-3 text-sm font-medium text-white empty:hidden print:hidden">
        {feedback}
        {manualCopy && <textarea readOnly aria-label={t("Text to copy", "Text zum Kopieren")} value={manualCopy} onFocus={(event) => event.target.select()} className={field} />}
      </div>
      <article className="hidden print:block">
        <p className="text-sm font-medium text-moss">{t("Website proposal", "Website-Angebot")}</p>
        <h1 className="mt-4 font-display text-5xl font-semibold tracking-tight wrap-anywhere">{place.name}</h1>
        {place.website && <p className="mt-2 wrap-anywhere">{place.website}</p>}
        {draft.note.trim() && <p className="mt-10 text-lg whitespace-pre-wrap wrap-anywhere">{draft.note}</p>}
        <h2 className="mt-10 border-t hairline pt-6 font-display text-2xl font-semibold">{place.website ? t("A homepage refresh", "Neugestaltung der Startseite") : t("A one-page website", "Eine kompakte Website")}</h2>
        <p className="mt-3 text-lg whitespace-pre-wrap wrap-anywhere">{draft.idea}</p>
        <h2 className="mt-10 font-display text-2xl font-semibold">{t("Next step", "Nächster Schritt")}</h2>
        <p className="mt-3 text-lg">{t("If this would help your customers, reply to request a homepage mockup. We can agree on the scope, timeline and fee before work begins.", "Bei Interesse sende ich Ihnen gern einen Entwurf. Umfang, Zeitplan und Preis vereinbaren wir vor Projektbeginn.")}</p>
      </article>
    </dialog>
  );
}

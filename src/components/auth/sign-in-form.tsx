"use client";

import { useEdition } from "@/components/edition";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CircleNotch, EnvelopeSimple, GoogleLogo } from "@phosphor-icons/react";
import { authClient } from "@/lib/auth-client";

const inputClass = "min-h-12 w-full rounded-lg border border-ink/20 bg-white px-4 text-base text-ink placeholder:text-muted focus:border-moss focus:outline-none focus:ring-2 focus:ring-moss/25 disabled:opacity-60";

export function SignInForm({ googleEnabled, emailEnabled = true, destination = "/account" }: { googleEnabled: boolean; emailEnabled?: boolean; destination?: string }) {
  const { t } = useEdition();
  const router = useRouter();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"google" | "send" | "verify" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const codeInput = useRef<HTMLInputElement>(null);

  async function handleGoogle() {
    setError(null);
    setBusy("google");
    const { error: googleError } = await authClient.signIn.social({
      provider: "google",
      callbackURL: destination,
      errorCallbackURL: "/sign-in",
    });
    if (googleError) {
      setError(t("Google sign-in could not start. Please try again.", "Google-Anmeldung fehlgeschlagen. Versuche es erneut."));
      setBusy(null);
    }
  }

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError(t("Enter an email address like name@example.com.", "Gib eine gültige E-Mail-Adresse wie name@example.com ein."));
      return;
    }
    setError(null);
    setNotice(null);
    setBusy("send");
    const { error: sendError } = await authClient.emailOtp.sendVerificationOtp({ email: trimmed, type: "sign-in" });
    setBusy(null);
    if (sendError) {
      setError(
        sendError.status === 503 || sendError.code === "EMAIL_NOT_CONFIGURED"
          ? t("Email sign-in is not connected on this server yet. Add RESEND_API_KEY to send 6-digit codes.", "Die E-Mail-Anmeldung ist noch nicht verbunden. Füge RESEND_API_KEY hinzu, um Codes zu senden.")
          : t("We could not send a code right now. Please try again in a minute.", "Der Code konnte nicht gesendet werden. Versuche es in einer Minute erneut."),
      );
      return;
    }
    setEmail(trimmed);
    setCode("");
    setNotice(t(`We sent a 6-digit code to ${trimmed}. It expires in 10 minutes.`, `Wir haben einen sechsstelligen Code an ${trimmed} gesendet. Er ist 10 Minuten gültig.`));
    setStep("code");
    requestAnimationFrame(() => codeInput.current?.focus());
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError(t("Enter the 6-digit code from your email.", "Gib den sechsstelligen Code aus der E-Mail ein."));
      return;
    }
    setError(null);
    setBusy("verify");
    const { error: verifyError } = await authClient.signIn.emailOtp({ email, otp: code });
    setBusy(null);
    if (verifyError) {
      setError(t("That code did not work. Check the latest email or send a new code.", "Der Code ist ungültig. Prüfe die letzte E-Mail oder fordere einen neuen Code an."));
      return;
    }
    router.push(destination);
    router.refresh();
  }

  return (
    <div>
      <h1 className="font-display text-[2.6rem] leading-[0.98] font-semibold tracking-[-0.045em] md:text-5xl">
        {step === "email" ? t("Sign in or create your account", "Anmelden oder Konto erstellen") : t("Check your inbox", "Prüfe dein Postfach")}
      </h1>
      <p className="mt-4 max-w-[32ch] leading-relaxed text-secondary">
        {step === "email" ? t("One code. No password to remember.", "Ein Code. Kein Passwort nötig.") : t("Enter the code we just sent you to finish signing in.", "Gib den Code ein, um dich anzumelden.")}
      </p>

      {step === "email" ? (
        <>
          <button
            type="button"
            onClick={handleGoogle}
            disabled={busy !== null || !googleEnabled}
            aria-describedby={!googleEnabled ? "google-not-ready" : undefined}
            className="mt-8 flex min-h-12 w-full items-center justify-center gap-3 rounded-lg border border-ink/20 bg-white px-5 font-semibold text-ink transition-colors hover:border-ink/45 hover:bg-mist disabled:cursor-not-allowed disabled:opacity-55"
          >
            {busy === "google" ? <CircleNotch size={18} className="animate-spin" aria-hidden="true" /> : <GoogleLogo size={18} aria-hidden="true" />}
            {t("Continue with Google", "Weiter mit Google")}
          </button>
          {!googleEnabled && (
            <p id="google-not-ready" className="mt-3 text-sm leading-relaxed text-muted">
              {t("Google sign-in is not connected yet. Use email below for now.", "Google ist noch nicht verbunden. Nutze vorerst deine E-Mail-Adresse.")}
            </p>
          )}

          <div className="my-7 flex items-center gap-4">
            <span className="h-px flex-1 bg-ink/15" />
            <span className="text-sm text-muted">{t("Or use email", "Oder per E-Mail")}</span>
            <span className="h-px flex-1 bg-ink/15" />
          </div>

          <form onSubmit={handleSend} noValidate>
            <label htmlFor="email" className="block text-sm font-semibold">{t("Email address", "E-Mail-Adresse")}</label>
            <div className="relative mt-2">
              <EnvelopeSimple size={18} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
              <input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="name@example.com"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={busy !== null || !emailEnabled}
                aria-invalid={error ? true : undefined}
                aria-describedby={!emailEnabled ? "email-not-ready" : error ? "auth-error" : undefined}
                className={`${inputClass} pr-4 pl-12`}
              />
            </div>
            {!emailEnabled && (
              <p id="email-not-ready" className="mt-3 rounded-lg bg-sand px-3 py-2 text-sm leading-relaxed text-ink">
                {t("Email sign-in is not connected yet on this server, so no code can be sent right now. Add RESEND_API_KEY in Cloudflare Workers to turn it on. You can still use the map and AI plugin without signing in.", "Die E-Mail-Anmeldung ist auf diesem Server noch nicht verbunden. Füge RESEND_API_KEY in Cloudflare Workers hinzu. Karte und KI-Plugin funktionieren auch ohne Anmeldung.")}
              </p>
            )}
            {error && <p id="auth-error" role="alert" className="mt-3 text-sm font-medium text-red-700">{error}</p>}
            <button type="submit" disabled={busy !== null || !emailEnabled} className="btn-primary mt-5 w-full disabled:cursor-not-allowed disabled:opacity-65">
              {busy === "send" ? <CircleNotch size={18} className="animate-spin" aria-hidden="true" /> : null}
              {busy === "send" ? t("Sending code", "Code wird gesendet") : t("Email me a code", "Code per E-Mail senden")}
              {busy !== "send" && <ArrowRight size={18} aria-hidden="true" />}
            </button>
          </form>
        </>
      ) : (
        <form onSubmit={handleVerify} noValidate className="mt-8">
          {notice && <p role="status" className="mb-5 rounded-xl bg-sage px-4 py-3 text-sm leading-relaxed text-forest">{notice}</p>}
          <label htmlFor="code" className="block text-sm font-semibold">{t("6-digit code", "Sechsstelliger Code")}</label>
          <input
            ref={codeInput}
            id="code"
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={6}
            required
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            disabled={busy !== null}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "auth-error" : undefined}
            className={`${inputClass} mt-2 text-center tabular-nums text-2xl tracking-[0.4em]`}
          />
          {error && <p id="auth-error" role="alert" className="mt-3 text-sm font-medium text-red-700">{error}</p>}
          <button type="submit" disabled={busy !== null} className="btn-primary mt-5 w-full disabled:cursor-not-allowed disabled:opacity-65">
            {busy === "verify" ? <CircleNotch size={18} className="animate-spin" aria-hidden="true" /> : null}
            {busy === "verify" ? t("Signing in", "Anmeldung läuft") : t("Sign in", "Anmelden")}
          </button>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
            <button type="button" onClick={() => { setStep("email"); setError(null); setNotice(null); }} className="min-h-11 rounded-lg px-1 font-medium text-muted underline-offset-4 hover:underline">
              {t("Use a different email", "Andere E-Mail verwenden")}
            </button>
            <button type="button" onClick={() => { setStep("email"); setError(null); setNotice(null); window.setTimeout(() => document.getElementById("email")?.focus(), 50); }} className="min-h-11 rounded-lg px-1 font-semibold text-moss underline-offset-4 hover:underline">
              {t("Send a new code", "Neuen Code senden")}
            </button>
          </div>
        </form>
      )}

      <p className="mt-8 text-xs leading-relaxed text-muted">
        {t("By continuing, you agree to use Nearby respectfully. We store your email to manage your account.", "Du erklärst dich damit einverstanden, Nearby respektvoll zu nutzen. Wir speichern deine E-Mail-Adresse für die Kontoverwaltung.")}
      </p>
    </div>
  );
}

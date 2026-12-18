import { CopyText } from "@/components/edition";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ArrowRight, SignOut } from "@phosphor-icons/react/dist/ssr";
import { auth } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";
import { listUserSubmissions } from "@/lib/submission-store";
import { listUserDemos } from "@/lib/demo-store";
import { AgentTokens } from "@/components/agent-tokens";
import { DemoList } from "@/components/demo-list";

export const metadata = { title: "Your account | Nearby" };
export const instant = false;

export default async function AccountPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");

  const { user } = session;
  const submissions = await listUserSubmissions(user.id);
  const demos = await listUserDemos(user.id);
  const agentEndpoint = new URL("/api/mcp", process.env.BETTER_AUTH_URL || "http://localhost:3000").toString();

  return (
    <main className="account-page min-h-dvh">
      <SiteHeader />
      <section className="account-shell mx-auto w-full max-w-[1080px] px-5 pt-10 pb-24 md:px-10 md:pt-16">
        <div className="mt-5 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-5xl leading-[0.98] font-semibold tracking-[-0.045em] md:text-6xl">
              <CopyText en="Your account" de="Dein Konto" />
            </h1>
            <p className="mt-4 wrap-anywhere text-lg text-secondary"><CopyText en="Signed in as" de="Angemeldet als" /> {user.email}</p>
          </div>
          <SignOutButton />
        </div>

        <div className="account-grid mt-14 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <article className="account-cta rounded-2xl bg-forest p-6 text-white md:p-8">
            <h2 className="max-w-[15ch] font-display text-3xl leading-[1.06] font-medium tracking-[-0.03em] md:text-4xl">
              <CopyText en="Find a business nearby" de="Finde einen Betrieb in deiner Nähe" />
            </h2>
            <p className="mt-4 max-w-[36ch] leading-relaxed text-white/70">
              <CopyText en="Open a business on the map to review its website and prepare a proposal." de="Wähle einen Betrieb auf der Karte, um die Website zu prüfen und ein Angebot vorzubereiten." />
            </p>
            <Link href="/map" className="mt-6 inline-flex min-h-11 items-center gap-2 font-medium hover:underline focus-visible:outline-white"><CopyText en="Open the map" de="Karte öffnen" /> <ArrowRight size={18} aria-hidden="true" /></Link>
            <div className="mt-6 border-t border-white/15 pt-6">
              <p className="text-sm text-white/75">Know a business that is missing from the map?</p>
              <Link href="/submit" className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4 focus-visible:outline-white">Add a business <ArrowRight size={18} aria-hidden="true" /></Link>
            </div>
          </article>
          <aside className="account-details flex flex-col rounded-2xl border hairline bg-white p-6 md:p-8">
            <h2 className="font-display text-2xl font-medium"><CopyText en="Account details" de="Kontodaten" /></h2>
            <dl className="mt-6 space-y-5">
              <div>
                <dt className="text-sm text-muted">Name</dt>
                <dd className="mt-1 break-words font-semibold">{user.name || <CopyText en="Not set yet" de="Nicht angegeben" />}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted"><CopyText en="Email" de="E-Mail" /></dt>
                <dd className="mt-1 break-words font-semibold">{user.email}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted"><CopyText en="Email status" de="E-Mail-Status" /></dt>
                <dd className="mt-1 font-semibold">{user.emailVerified ? <CopyText en="Verified" de="Bestätigt" /> : <CopyText en="Not verified" de="Nicht bestätigt" />}</dd>
              </div>
            </dl>
            <Link href="/" className="mt-auto inline-flex min-h-11 items-center gap-2 self-start pt-8 text-sm font-semibold text-moss underline-offset-4 hover:underline">
              <CopyText en="Back to the home page" de="Zur Startseite" />
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </aside>
        </div>
        <section aria-labelledby="your-submissions" className="mt-10 rounded-2xl border hairline bg-white p-6 md:p-8">
          <h2 id="your-submissions" className="font-display text-2xl font-medium">Your submissions</h2>
          {submissions.length === 0 ? (
            <p className="mt-3 text-secondary">You haven’t added a business yet.</p>
          ) : (
            <ul className="mt-5 divide-y divide-ink/10">
              {submissions.map((submission) => (
                <li key={submission.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="min-w-0"><p className="font-semibold wrap-anywhere">{submission.name}</p><p className="text-sm text-secondary wrap-anywhere">{submission.category}{submission.address && ` · ${submission.address}`}</p></div>
                  <span className="rounded-full bg-sage px-3 py-1 text-xs font-semibold capitalize text-forest">{submission.status}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section aria-labelledby="your-demos" className="mt-10 rounded-2xl border hairline bg-white p-6 md:p-8">
          <h2 id="your-demos" className="font-display text-2xl font-medium">Your demos</h2>
          <DemoList demos={demos} />
        </section>
        <AgentTokens endpoint={agentEndpoint} />
      </section>
    </main>
  );
}

function SignOutButton() {
  return (
    <form action={signOut}>
      <button type="submit" className="btn-quiet text-sm">
        <SignOut size={18} aria-hidden="true" />
        <CopyText en="Sign out" de="Abmelden" />
      </button>
    </form>
  );
}

async function signOut() {
  "use server";
  await auth.api.signOut({ headers: await headers() });
  redirect("/");
}

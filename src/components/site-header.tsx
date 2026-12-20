import Link from "next/link";
import { headers } from "next/headers";
import { MobileMenu } from "./mobile-menu";
import { CopyText, EditionPicker } from "./edition";
import { auth } from "@/lib/auth";

export async function SiteHeader({ exploring = false }: { exploring?: boolean }) {
  const session = await auth.api.getSession({ headers: await headers() });
  const links = (
    <>
      {!exploring && <Link href="/map"><CopyText en="Explore" de="Entdecken" /></Link>}
      <Link href="/connect"><CopyText en="AI plugin" de="KI-Plugin" /></Link>
      <Link href="/#how-it-works"><CopyText en="How it works" de="So geht’s" /></Link>
      <Link className="account-link" href={session ? "/account" : "/sign-in"}>{session ? <CopyText en="Your account" de="Mein Konto" /> : <CopyText en="Sign in" de="Anmelden" />}</Link>
    </>
  );
  return (
    <header className={`atlas-header mx-auto flex w-full shrink-0 items-center justify-between ${exploring ? "h-14 max-w-[1600px] px-4 md:px-6" : "h-20 max-w-[1320px] px-6 md:px-8"}`}>
      <Link href="/" className="brand inline-flex items-center gap-3 rounded-full">
        <span aria-hidden="true" className="brand-mark"><span className="brand-dot" /></span>
        <span className="brand-word font-display text-2xl font-semibold tracking-[-0.04em]">nearby.</span>
      </Link>
      <nav aria-label="Site" className="flex items-center gap-1 text-sm font-medium underline-offset-4 sm:gap-4 [&_a]:flex [&_a]:min-h-11 [&_a]:items-center [&_a:hover]:underline">
        <EditionPicker />
        <div className="desktop-links hidden gap-5 sm:flex">{links}</div>
        <MobileMenu exploring={exploring}>{links}</MobileMenu>
      </nav>
    </header>
  );
}

import Link from "next/link";
import { MobileMenu } from "./mobile-menu";
import { CopyText, EditionPicker } from "./edition";

export function SiteHeader({ exploring = false }: { exploring?: boolean }) {
  const links = (
    <>
      {!exploring && <Link href="/map"><CopyText en="Explore" de="Entdecken" /></Link>}
      <Link href="/library"><CopyText en="Library" de="Bibliothek" /></Link>
      <Link href="/analyze"><CopyText en="Analyze" de="Analysieren" /></Link>
      <Link className="account-link" href="/connect"><CopyText en="AI plugin" de="KI-Plugin" /></Link>
    </>
  );
  return (
    <header className={`atlas-header mx-auto flex w-full shrink-0 items-center justify-between ${exploring ? "h-14 max-w-[1600px] px-4 md:px-6" : "h-20 max-w-[1320px] px-6 md:px-8"}`}>
      <Link href="/" className="brand inline-flex items-center gap-2.5 rounded-full">
        <img src="/nearby-logo.webp" alt="" width={34} height={34} className="size-[34px] rounded-[9px] object-contain" />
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


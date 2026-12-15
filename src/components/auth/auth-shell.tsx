import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, MapPin } from "@phosphor-icons/react/dist/ssr";
import { AtlasScene } from "@/components/atlas-scene";
import { CopyText, EditionPicker } from "@/components/edition";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="atlas-auth vivid-auth panorama">
      <header className="atlas-header atlas-auth-header mx-auto flex w-full items-center justify-between">
        <Link href="/" className="brand inline-flex items-center gap-3 rounded-full">
          <span aria-hidden="true" className="brand-mark"><span className="brand-dot" /></span>
          <span className="brand-word font-display text-2xl font-semibold tracking-[-0.04em]">nearby.</span>
        </Link>
        <EditionPicker />
      </header>
      <div className="auth-layout">
        <section className="auth-story" aria-label="About Nearby">
          <p className="auth-story-kicker"><MapPin size={18} weight="fill" aria-hidden="true" /><CopyText en="The world is full of good businesses" de="Die Welt ist voller guter Betriebe" /></p>
          <p className="auth-story-title"><CopyText en="Make your next introduction count." de="Mach deine nächste Vorstellung unvergesslich." /></p>
          <p className="auth-story-copy"><CopyText en="Sign in to discover local businesses, shape a thoughtful proposal, and start a real conversation." de="Melde dich an, entdecke lokale Betriebe, erstelle ein durchdachtes Angebot und beginne ein echtes Gespräch." /></p>
          <Link href="/map" className="auth-story-link"><CopyText en="Explore without an account" de="Ohne Konto entdecken" /><ArrowRight size={18} aria-hidden="true" /></Link>
        </section>
        <section className="auth-form">
          {children}
          <Link href="/" className="auth-back mt-6 inline-block text-sm font-medium underline underline-offset-4">
            <CopyText en="Back home" de="Zur Startseite" />
          </Link>
        </section>
      </div>
      <AtlasScene compact />
    </main>
  );
}

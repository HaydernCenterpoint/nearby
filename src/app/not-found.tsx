import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, MapPin } from "@phosphor-icons/react/dist/ssr";
import { AtlasScene } from "@/components/atlas-scene";
import { CopyText } from "@/components/edition";
import { SiteHeader } from "@/components/site-header";

export default function NotFound() {
  return (
    <main className="atlas-auth vivid-auth panorama">
      <Suspense fallback={<div className="h-20" />}><SiteHeader /></Suspense>
      <section className="not-found">
        <p className="not-found-kicker"><MapPin size={20} weight="fill" aria-hidden="true" /><CopyText en="Off the map" de="Außerhalb der Karte" /></p>
        <h1><CopyText en="This pin doesn’t exist." de="Diesen Ort gibt es nicht." /></h1>
        <p><CopyText en="The page may have moved. Head home or open the map to find your next local business." de="Diese Seite wurde möglicherweise verschoben. Geh zur Startseite oder öffne die Karte, um einen lokalen Betrieb zu finden." /></p>
        <div className="not-found-actions">
          <Link href="/" className="atlas-action"><CopyText en="Back home" de="Zur Startseite" /><ArrowRight size={18} aria-hidden="true" /></Link>
          <Link href="/map" className="atlas-secondary"><CopyText en="Explore the map" de="Karte öffnen" /></Link>
        </div>
      </section>
      <AtlasScene compact />
    </main>
  );
}

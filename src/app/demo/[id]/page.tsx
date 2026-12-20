import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Phone } from "@phosphor-icons/react/dist/ssr";
import { DemoInteractions, DemoServices } from "@/components/demo-interactions";
import { demoPhoneHref } from "@/lib/demo-actions";
import { demoCopy, demoLanguage } from "@/lib/demo-copy";
import { getDemo } from "@/lib/demo-store";

export const metadata: Metadata = { robots: { index: false, follow: false } };
export const instant = false;

export default async function DemoPage({ params }: { params: Promise<{ id: string }> }) {
  const saved = await getDemo((await params).id);
  if (!saved) notFound();
  const { place, demo } = saved;
  const language = demoLanguage(demo.language);
  const copy = demoCopy(language);
  const phoneHref = demoPhoneHref(place.phone);
  const callLabel = copy.call.replace("{phone}", place.phone ?? "");
  return (
    <main lang={language} className={`demo-page demo-${demo.palette}`}>
      <DemoInteractions
        disclaimer={copy.disclaimer}
        phone={place.phone}
        callLabel={callLabel}
        directionsLabel={copy.directions}
        mapsUrl={place.mapsUrl}
        email={place.email}
        emailSubject={demo.emailSubject}
        emailBody={demo.emailBody}
        previewPath={`/demo/${saved.id}`}
      >
        <header className="demo-nav"><Link href="/map" className="demo-brand">nearby. <span>{copy.preview}</span></Link><span className="demo-nav-note">{place.name}</span></header>
        <section className="demo-hero">
          <div className="demo-hero-copy">
            <p className="demo-kicker">{place.category} · {place.address !== "Address not provided" ? place.address : copy.local}</p>
            <h1>{demo.headline}</h1>
            <p className="demo-intro">{demo.intro}</p>
            <div className="demo-actions">
              <a className="demo-primary" href={phoneHref ?? place.mapsUrl} target={phoneHref ? undefined : "_blank"} rel="noopener noreferrer nofollow">{phoneHref ? demo.cta : copy.directions}</a>
              <span>{demo.ctaDetail}</span>
            </div>
          </div>
          <div className="demo-orb" aria-hidden="true"><span /></div>
        </section>
        <section className="demo-services" aria-labelledby="demo-services-title">
          <p className="demo-label">{copy.know}</p><h2 id="demo-services-title">{copy.path}</h2>
          <DemoServices services={demo.services} />
        </section>
        <section className="demo-story"><div><p className="demo-label">{copy.story}</p><h2>{place.name}</h2><p>{demo.story}</p></div><div className="demo-location"><MapPin size={26} aria-hidden="true" /><strong>{place.address !== "Address not provided" ? place.address : copy.find}</strong><a href={place.mapsUrl} target="_blank" rel="noopener noreferrer nofollow">{copy.directions}</a></div></section>
        <section className="demo-sections">{demo.sections.map((section) => <article key={section.heading}><h3>{section.heading}</h3><p>{section.body}</p></article>)}</section>
        <section className="demo-contact"><h2>{copy.ready}</h2><p>{demo.ctaDetail}</p><div>{phoneHref ? <a className="demo-primary" href={phoneHref}><Phone size={18} aria-hidden="true" />{callLabel}</a> : <a className="demo-primary" href={place.mapsUrl} target="_blank" rel="noopener noreferrer nofollow">{copy.listing}</a>}<Link href="/map"><ArrowLeft size={18} aria-hidden="true" />{copy.back}</Link></div></section>
        <footer className="demo-footer">{copy.footer}</footer>
      </DemoInteractions>
    </main>
  );
}

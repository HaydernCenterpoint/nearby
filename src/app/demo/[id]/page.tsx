import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Phone } from "@phosphor-icons/react/dist/ssr";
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
  const phone = place.phone?.replace(/[^+\d]/g, "");
  const contactEmail = process.env.CONTACT_EMAIL?.trim();
  const reportHref = contactEmail ? `mailto:${contactEmail}?subject=${encodeURIComponent(`Report preview: ${place.name}`)}&body=${encodeURIComponent(`Preview ID: ${saved.id}`)}` : "/terms#takedown";
  return (
    <main lang={language} className={`demo-page demo-${demo.palette}`}>
      <header className="demo-nav"><Link href="/map" className="demo-brand">nearby. <span>{copy.preview}</span></Link><span className="demo-disclaimer">{copy.disclaimer}</span></header>
      <section className="demo-hero">
        <p className="demo-kicker">{place.category} · {place.address !== "Address not provided" ? place.address : copy.local}</p>
        <h1>{demo.headline}</h1>
        <p className="demo-intro">{demo.intro}</p>
        <div className="demo-actions">
          <a className="demo-primary" href={phone ? `tel:${phone}` : place.mapsUrl} target={phone ? undefined : "_blank"} rel="noreferrer">{demo.cta}</a>
          <span>{demo.ctaDetail}</span>
        </div>
        <div className="demo-orb" aria-hidden="true"><span /></div>
      </section>
      <section className="demo-services" aria-labelledby="demo-services-title">
        <p className="demo-label">{copy.know}</p><h2 id="demo-services-title">{copy.path}</h2>
        <div className="demo-service-grid">{demo.services.map((service) => <article key={service.name}><h3>{service.name}</h3><p>{service.detail}</p></article>)}</div>
      </section>
      <section className="demo-story"><div><p className="demo-label">{copy.story}</p><h2>{place.name}</h2><p>{demo.story}</p></div><div className="demo-location"><MapPin size={26} aria-hidden="true" /><strong>{place.address !== "Address not provided" ? place.address : copy.find}</strong><a href={place.mapsUrl} target="_blank" rel="noreferrer">{copy.directions}</a></div></section>
      <section className="demo-sections">{demo.sections.map((section) => <article key={section.heading}><h3>{section.heading}</h3><p>{section.body}</p></article>)}</section>
      <section className="demo-contact"><h2>{copy.ready}</h2><p>{demo.ctaDetail}</p><div>{phone ? <a className="demo-primary" href={`tel:${phone}`}><Phone size={18} aria-hidden="true" />{copy.call.replace("{phone}", place.phone ?? "")}</a> : <a className="demo-primary" href={place.mapsUrl} target="_blank" rel="noreferrer">{copy.listing}</a>}<Link href="/map"><ArrowLeft size={18} aria-hidden="true" />{copy.back}</Link></div></section>
      <footer className="demo-footer">{copy.footer} · <a href={reportHref} className="underline underline-offset-4">Report this page</a></footer>
    </main>
  );
}

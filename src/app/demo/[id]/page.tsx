import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Phone } from "@phosphor-icons/react/dist/ssr";
import { getDemo } from "@/lib/demo-store";

export const instant = false;

export default async function DemoPage({ params }: { params: Promise<{ id: string }> }) {
  const saved = await getDemo((await params).id);
  if (!saved) notFound();
  const { place, demo } = saved;
  const phone = place.phone?.replace(/[^+\d]/g, "");
  return (
    <main className={`demo-page demo-${demo.palette}`}>
      <header className="demo-nav"><Link href="/map" className="demo-brand">nearby. <span>preview</span></Link><span className="demo-disclaimer">Independent website concept · Not an official site</span></header>
      <section className="demo-hero">
        <p className="demo-kicker">{place.category} · {place.address !== "Address not provided" ? place.address : "Local business"}</p>
        <h1>{demo.headline}</h1>
        <p className="demo-intro">{demo.intro}</p>
        <div className="demo-actions">
          <a className="demo-primary" href={phone ? `tel:${phone}` : place.mapsUrl} target={phone ? undefined : "_blank"} rel="noreferrer">{demo.cta}</a>
          <span>{demo.ctaDetail}</span>
        </div>
        <div className="demo-orb" aria-hidden="true"><span /></div>
      </section>
      <section className="demo-services" aria-labelledby="demo-services-title">
        <p className="demo-label">What to know</p><h2 id="demo-services-title">A simpler path for customers.</h2>
        <div className="demo-service-grid">{demo.services.map((service) => <article key={service.name}><h3>{service.name}</h3><p>{service.detail}</p></article>)}</div>
      </section>
      <section className="demo-story"><div><p className="demo-label">The local story</p><h2>{place.name}</h2><p>{demo.story}</p></div><div className="demo-location"><MapPin size={26} aria-hidden="true" /><strong>{place.address !== "Address not provided" ? place.address : "Find us on the map"}</strong><a href={place.mapsUrl} target="_blank" rel="noreferrer">Open directions</a></div></section>
      <section className="demo-sections">{demo.sections.map((section) => <article key={section.heading}><h3>{section.heading}</h3><p>{section.body}</p></article>)}</section>
      <section className="demo-contact"><h2>Ready when you are.</h2><p>{demo.ctaDetail}</p><div>{phone ? <a className="demo-primary" href={`tel:${phone}`}><Phone size={18} aria-hidden="true" />Call {place.phone}</a> : <a className="demo-primary" href={place.mapsUrl} target="_blank" rel="noreferrer">Visit the listing</a>}<Link href="/map"><ArrowLeft size={18} aria-hidden="true" />Back to Nearby</Link></div></section>
      <footer className="demo-footer">A speculative concept created with Nearby · Details should be confirmed with the business.</footer>
    </main>
  );
}

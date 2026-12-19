"use client";

import { useState, type ReactNode } from "react";
import { Copy, Desktop, DeviceMobile, EnvelopeSimple, MapPin, Phone, Plus } from "@phosphor-icons/react";
import { copyDemoLink, demoPhoneHref, ownerEmailHref } from "@/lib/demo-actions";
import type { DemoService } from "@/lib/demo";

type DemoInteractionsProps = {
  children: ReactNode;
  disclaimer: string;
  phone: string | null;
  callLabel: string;
  directionsLabel: string;
  mapsUrl: string;
  email?: string | null;
  emailSubject: string;
  emailBody: string;
  previewPath: string;
};

export function DemoInteractions({
  children,
  disclaimer,
  phone,
  callLabel,
  directionsLabel,
  mapsUrl,
  email,
  emailSubject,
  emailBody,
  previewPath,
}: DemoInteractionsProps) {
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  const phoneHref = demoPhoneHref(phone);
  const draftHref = ownerEmailHref({ email, subject: emailSubject, body: emailBody, previewUrl: previewPath });

  async function copyPreviewLink() {
    try {
      await copyDemoLink(window.location.href);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
  }

  return (
    <div className="demo-preview" data-viewport={viewport}>
      <aside className="demo-ownerbar" aria-label="Concept preview tools">
        <p className="demo-ownerbar-disclaimer">{disclaimer}</p>
        <div className="demo-ownerbar-actions">
          <div className="demo-viewport-switch" role="group" aria-label="Preview width">
            <button type="button" aria-pressed={viewport === "desktop"} onClick={() => setViewport("desktop")}>
              <Desktop size={17} aria-hidden="true" />Desktop
            </button>
            <button type="button" aria-pressed={viewport === "mobile"} onClick={() => setViewport("mobile")}>
              <DeviceMobile size={17} aria-hidden="true" />Mobile
            </button>
          </div>
          <button type="button" className="demo-ownerbar-button" onClick={copyPreviewLink}>
            <Copy size={17} aria-hidden="true" />{copyState === "copied" ? "Link copied" : "Copy preview link"}
          </button>
          <a
            className="demo-ownerbar-button"
            href={draftHref}
            onClick={(event) => {
              event.currentTarget.href = ownerEmailHref({ email, subject: emailSubject, body: emailBody, previewUrl: window.location.href });
            }}
          >
            <EnvelopeSimple size={17} aria-hidden="true" />Draft owner email
          </a>
        </div>
        <span className="demo-sr-only" role="status">
          {copyState === "copied" ? "Preview link copied." : copyState === "error" ? "Copy failed. Use your browser address bar." : ""}
        </span>
        {copyState === "error" && <p className="demo-copy-error">Copy failed. Use your browser address bar.</p>}
        <p className="demo-ownerbar-note">The email opens as a draft. Nothing is sent automatically.</p>
      </aside>
      <div className="demo-device">{children}</div>
      <nav className="demo-customer-dock" aria-label="Customer actions">
        {phoneHref ? (
          <a className="demo-dock-call" href={phoneHref}><Phone size={19} aria-hidden="true" /><span>{callLabel}</span></a>
        ) : (
          <span className="demo-dock-missing"><Phone size={19} aria-hidden="true" />Phone not listed</span>
        )}
        <a className="demo-dock-directions" href={mapsUrl} target="_blank" rel="noopener noreferrer nofollow">
          <MapPin size={19} aria-hidden="true" /><span>{directionsLabel}</span>
        </a>
      </nav>
    </div>
  );
}

export function DemoServices({ services }: { services: DemoService[] }) {
  return (
    <div className="demo-service-grid">
      {services.map((service) => (
        <details className="demo-service" key={service.name}>
          <summary>
            <span className="demo-service-title">{service.name}</span>
            <span className="demo-service-icon" aria-hidden="true"><Plus size={20} /></span>
          </summary>
          <p>{service.detail}</p>
        </details>
      ))}
    </div>
  );
}

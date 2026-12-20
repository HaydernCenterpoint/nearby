"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CrosshairSimple, MagnifyingGlass, MapPin, PushPin, X } from "@phosphor-icons/react";
import { useEdition } from "@/components/edition";
import type { Position } from "@/lib/places";

const PRESETS: { label: string; area: string; point: Position }[] = [
  { label: "London · Shoreditch", area: "Shoreditch, London", point: { lat: 51.524, lng: -0.078 } },
  { label: "Paris · Le Marais", area: "Le Marais, Paris", point: { lat: 48.857, lng: 2.358 } },
  { label: "Berlin · Kreuzberg", area: "Kreuzberg, Berlin", point: { lat: 52.499, lng: 13.418 } },
  { label: "New York · Brooklyn", area: "Williamsburg, Brooklyn", point: { lat: 40.714, lng: -73.961 } },
  { label: "Madrid · Centro", area: "Centro, Madrid", point: { lat: 40.417, lng: -3.704 } },
  { label: "Đà Nẵng · Hải Châu", area: "Đà Nẵng, Vietnam", point: { lat: 16.067, lng: 108.221 } },
  { label: "Hạ Long", area: "Hạ Long, Vietnam", point: { lat: 20.951, lng: 107.078 } },
  { label: "Kyiv · Podil", area: "Podil, Kyiv", point: { lat: 50.464, lng: 30.517 } },
  { label: "Chiang Mai · Old City", area: "Old City, Chiang Mai", point: { lat: 18.788, lng: 98.985 } },
  { label: "Jaipur · Pink City", area: "Jaipur, India", point: { lat: 26.922, lng: 75.824 } },
];

type Props = {
  initialArea: string;
  onPickArea: (area: string) => void;
  onPickPoint: (point: Position, label: string) => void;
  onDropPin: () => void;
  onUseDevice: () => void;
  onClose: () => void;
};

export function LocationPicker({ initialArea, onPickArea, onPickPoint, onDropPin, onUseDevice, onClose }: Props) {
  const { t } = useEdition();
  const dialog = useRef<HTMLDialogElement>(null);
  const [input, setInput] = useState(initialArea);

  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    onPickArea(trimmed);
  }

  return (
    <dialog
      ref={dialog}
      onCancel={onClose}
      aria-labelledby="location-picker-title"
      className="business-review fixed inset-0 m-auto max-h-[90dvh] w-[min(560px,94vw)] max-w-none overflow-y-auto overscroll-contain rounded-2xl bg-white text-ink shadow-xl"
    >
      <div className="flex items-start justify-between gap-4 border-b border-ink/10 px-5 py-4 sm:px-6">
        <div>
          <p className="text-xs font-semibold text-moss">{t("Privacy-first location", "Datenschutzfreundliche Ortung")}</p>
          <h2 id="location-picker-title" className="mt-0.5 font-display text-2xl font-semibold tracking-tight">
            {t("Pick a location", "Ort auswählen")}
          </h2>
        </div>
        <button type="button" onClick={onClose} aria-label={t("Close location picker", "Ortsauswahl schließen")} className="grid size-10 shrink-0 place-items-center rounded-lg bg-mist transition-colors hover:bg-sage">
          <X size={18} />
        </button>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
          <label className="flex min-h-11 flex-1 items-center gap-2 rounded-xl border border-ink/20 bg-white px-3 focus-within:border-moss focus-within:ring-2 focus-within:ring-moss/15">
            <MagnifyingGlass size={18} aria-hidden="true" className="shrink-0 text-moss" />
            <span className="sr-only">{t("City, neighborhood, or street", "Stadt, Stadtteil oder Straße")}</span>
            <input
              autoFocus
              type="search"
              value={input}
              maxLength={100}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("City, neighborhood, or street", "Stadt, Stadtteil oder Straße")}
              className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted sm:text-sm"
            />
          </label>
          <button type="submit" disabled={!input.trim()} className="btn-primary min-h-11 shrink-0 px-5 text-sm disabled:opacity-50">
            {t("Use area", "Ort nutzen")}
          </button>
        </form>

        <button
          type="button"
          onClick={onDropPin}
          className="btn-quiet w-full justify-start bg-mist/60 px-4 text-sm"
        >
          <PushPin size={18} aria-hidden="true" className="text-moss" />
          {t("Drop a pin directly on the map", "Stecknadel direkt auf der Karte setzen")}
        </button>

        <div>
          <p className="mb-2.5 text-xs font-semibold text-muted">{t("Popular neighborhoods", "Beliebte Viertel")}</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => onPickPoint(preset.point, preset.area)}
                className="flex items-center gap-2.5 rounded-xl border border-ink/10 bg-mist/60 px-3.5 py-2.5 text-left text-sm font-medium text-ink transition-[background-color,border-color,transform] duration-150 hover:border-moss/40 hover:bg-sage active:scale-[0.98]"
              >
                <MapPin size={16} aria-hidden="true" className="shrink-0 text-moss" />
                <span className="truncate">{preset.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-ink/10 pt-4">
          <button
            type="button"
            onClick={onUseDevice}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-medium text-secondary transition-colors hover:bg-mist hover:text-forest"
          >
            <CrosshairSimple size={17} aria-hidden="true" />
            {t("Use device location instead (rounded to ~100 m)", "Gerätestandort verwenden (auf ca. 100 m gerundet)")}
          </button>
        </div>
      </div>
    </dialog>
  );
}


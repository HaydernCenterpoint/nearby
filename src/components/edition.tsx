"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { CaretDown, Check, GlobeHemisphereWest } from "@phosphor-icons/react";
import { EDITIONS, editionForBrowser, editionInfo, type Edition } from "@/lib/editions";
import { translate } from "@/lib/interface-copy";

export type { Edition };

const storageKey = "nearby.edition";
let memoryEdition: Edition = "world";
let browserEdition: Edition | undefined;

function detectEdition(): Edition {
  if (browserEdition) return browserEdition;
  let languages: string[] = [];
  let timeZone = "";
  try {
    languages = navigator.languages?.length ? [...navigator.languages] : [navigator.language];
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    /* Fall back to the international edition. */
  }
  browserEdition = editionForBrowser(languages, timeZone);
  return browserEdition;
}

function readEdition(): Edition {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return detectEdition();
    return EDITIONS.find((item) => item.id === saved)?.id ?? memoryEdition;
  } catch {
    return memoryEdition;
  }
}

function subscribe(refresh: () => void) {
  window.addEventListener(storageKey, refresh);
  window.addEventListener("storage", refresh);
  return () => {
    window.removeEventListener(storageKey, refresh);
    window.removeEventListener("storage", refresh);
  };
}

function change(id: Edition) {
  if (readEdition() === id) return;
  const commit = () => flushSync(() => applyEdition(id));
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    commit();
    return;
  }
  document.startViewTransition(commit);
}

function applyEdition(id: Edition) {
  memoryEdition = id;
  try {
    localStorage.setItem(storageKey, id);
  } catch {
    /* Keep the session choice. */
  }
  window.dispatchEvent(new Event(storageKey));
}

export function EditionLanguage() {
  const { edition } = useEdition();
  useEffect(() => {
    const info = editionInfo(edition);
    document.documentElement.lang = info.lang;
    document.documentElement.dataset.edition = edition;
  }, [edition]);
  return null;
}

export function useEdition() {
  // Each streamed boundary must hydrate with the same edition as its server HTML.
  const edition = useSyncExternalStore(subscribe, readEdition, (): Edition => "world");
  const de = edition === "de";
  return {
    edition,
    info: editionInfo(edition),
    change,
    de,
    t: (en: string, german: string) => translate(edition, en, german),
  };
}

export function CopyText({ en, de }: { en: string; de: string }) {
  return useEdition().t(en, de);
}

export function EditionFlag({ edition }: { edition: Edition }) {
  if (edition === "world") return <GlobeHemisphereWest className="edition-globe" size={24} aria-hidden="true" />;
  const country = edition === "uk" ? "gb" : edition;
  return <span className="edition-flag" aria-hidden="true" style={{ backgroundImage: `url(/flags/${country}.svg)` }} />;
}

export function EditionPicker() {
  const { edition, change: setEdition, t } = useEdition();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const current = editionInfo(edition);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="edition-picker" ref={root}>
      <button
        ref={trigger}
        type="button"
        className="edition-trigger"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls="edition-menu"
        aria-label={`${t("Choose your edition", "Wähle deine Ausgabe")}: ${current.name}`}
        onClick={() => setOpen((value) => !value)}
      >
        <EditionFlag edition={edition} />
        <span className="edition-label-full">{current.name}</span>
        <CaretDown size={14} aria-hidden="true" className="edition-caret" />
      </button>

      {open && (
        <div id="edition-menu" className="edition-menu" role="group" aria-label={t("Choose your edition", "Wähle deine Ausgabe")}>
          <p className="edition-menu-title">{t("Choose your edition", "Wähle deine Ausgabe")}</p>
          {EDITIONS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className="edition-option"
              style={{ "--opt-i": idx } as React.CSSProperties}
              aria-pressed={item.id === edition}
              onClick={() => {
                setEdition(item.id);
                setOpen(false);
                trigger.current?.focus();
              }}
            >
              <EditionFlag edition={item.id} />
              <span className="edition-copy">
                <strong>{item.name}</strong>
                <small>{item.place}</small>
              </span>
              {item.id === edition && <Check size={18} weight="bold" aria-hidden="true" className="edition-check" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

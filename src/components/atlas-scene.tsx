"use client";

import { MapPin, CaretLeft, CaretRight, Pause, Play } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { editionScenes, type Edition, type Scene } from "@/lib/editions";
import { CountryScene, SceneArtwork } from "./landscapes";
import { useEdition } from "./edition";

function LocalTime({ zone }: { zone: string }) {
  const { info } = useEdition();
  const [time, setTime] = useState("");
  useEffect(() => {
    const formatter = new Intl.DateTimeFormat(info.locale, {
      timeZone: zone, hour: "2-digit", minute: "2-digit", timeZoneName: "short",
    });
    const update = () => setTime(formatter.format(new Date()));
    update();
    const timer = window.setInterval(update, 15000);
    return () => window.clearInterval(timer);
  }, [zone, info.locale]);
  return <span className="local-time">{time}</span>;
}

function Backdrop({ scene, edition }: { scene: string; edition: Edition }) {
  return (
    <div className="backdrop" aria-hidden="true">
      <CountryScene key={`${edition}-${scene}`} edition={edition} scene={scene} />
      <div className="reel-grid" />
    </div>
  );
}

function Reel({ scenes, compact }: { scenes: Scene[]; compact?: boolean }) {
  const { t, info, edition } = useEdition();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const player = useRef<HTMLDivElement>(null);
  const filmstrip = useRef<HTMLDivElement>(null);
  const view = scenes[index];

  useEffect(() => {
    const node = player.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setHidden(!entry.isIntersecting), { threshold: 0.05 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const strip = filmstrip.current;
    const thumb = strip?.children[index] as HTMLElement | undefined;
    if (!strip || !thumb) return;
    strip.scrollTo({
      left: thumb.offsetLeft - (strip.clientWidth - thumb.clientWidth) / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }, [index]);

  const step = (amount: number) => setIndex((current) => (current + amount + scenes.length) % scenes.length);

  return (
    <div ref={player} className={`reel${compact ? " reel-compact" : ""}`} data-paused={paused || hidden}>
      <Backdrop scene={view.id} edition={edition} />
      {!compact && (
        <div className="reel-bar">
          <div className="reel-now">
            <MapPin size={20} weight="fill" aria-hidden="true" className="place-pin" />
            <div className="place-credit" key={view.id}>
              <span className="place-eyebrow">{info.name} · {String(index + 1).padStart(2, "0")} / {String(scenes.length).padStart(2, "0")}</span>
              <strong>{view.title}</strong>
              <LocalTime zone={view.zone} />
            </div>
          </div>

          <div className="reel-controls">
            <div className="filmstrip-shell">
              <div ref={filmstrip} className="filmstrip" role="group" aria-label={t("Background scenes", "Hintergrundmotive")}>
                {scenes.map((scene, i) => (
                  <button
                    type="button"
                    key={scene.id}
                    className="reel-thumb"
                    aria-label={scene.title}
                    title={scene.title}
                    aria-pressed={index === i}
                    onClick={() => setIndex(i)}
                  >
                    <SceneArtwork edition={edition} scene={scene.id} />
                  </button>
                ))}
              </div>
            </div>

            <div className="reel-transport">
              <button type="button" className="reel-arrow" aria-label={t("Previous background scene", "Vorheriges Hintergrundmotiv")} onClick={() => step(-1)}>
                <CaretLeft size={18} weight="bold" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="scene-control"
                onClick={() => setPaused((value) => !value)}
                aria-label={paused ? t("Play background film", "Hintergrundfilm abspielen") : t("Pause background film", "Hintergrundfilm anhalten")}
                aria-pressed={paused}
              >
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <circle className="scene-ring" cx="24" cy="24" r="21" />
                  <circle
                    key={view.id}
                    className="scene-progress"
                    cx="24"
                    cy="24"
                    r="21"
                    pathLength="100"
                    onAnimationEnd={() => setIndex((current) => (current + 1) % scenes.length)}
                  />
                </svg>
                {paused ? <Play weight="fill" aria-hidden="true" /> : <Pause weight="fill" aria-hidden="true" />}
              </button>
              <button type="button" className="reel-arrow" aria-label={t("Next background scene", "Nächstes Hintergrundmotiv")} onClick={() => step(1)}>
                <CaretRight size={18} weight="bold" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AtlasScene({ compact = false }: { compact?: boolean }) {
  const { edition } = useEdition();
  return <Reel key={edition} scenes={editionScenes(edition)} compact={compact} />;
}

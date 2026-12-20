"use client";

import type { Edition } from "@/lib/editions";

type Art = { edition: Edition; scene: string; className?: string };

const FOCAL_POS: Partial<Record<Edition, string>> = {
  uk: "74% 44%",
  fr: "76% 42%",
  de: "74% 46%",
  us: "70% 50%",
  es: "74% 46%",
  vn: "74% 48%",
  in: "68% 46%",
  th: "76% 44%",
  ua: "74% 44%",
  world: "74% 48%",
};

const STARS = [
  [48, 12, 2.2], [58, 22, 1.8], [67, 9, 2.5], [79, 16, 1.6], [88, 11, 2.1],
  [93, 27, 1.7], [55, 31, 1.5], [73, 25, 2], [84, 30, 1.4], [63, 18, 1.6],
];

const LANTERNS = [
  [48, 62, 1.0, 0], [59, 48, 0.72, -3], [69, 70, 0.85, -6], [82, 54, 0.78, -9], [90, 66, 0.65, -12],
];

export function SceneArtwork({ edition, scene, className = "", live = false }: Art & { live?: boolean }) {
  const src = live ? `/scenes/${edition}.webp` : `/scenes/${edition}-thumb.webp`;
  const night = scene === "night";
  return (
    <div className={`country-scene ${className}`} data-edition={edition} data-scene={scene} aria-hidden="true">
      <img
        className={`scene-plate${live ? " scene-plate-live" : ""}`}
        src={src}
        alt=""
        decoding="async"
        fetchPriority={live ? "high" : "low"}
        style={{ objectPosition: FOCAL_POS[edition] ?? "72% 46%" }}
      />
      <span className="scene-grade" />
      {live && (
        <>
          <svg className="scene-motion-layer" viewBox="0 0 1000 667" preserveAspectRatio="xMidYMid slice">
            <g className="drifting" fill="#fff8ea" opacity={night ? 0.14 : 0.42}>
              <path d="M360 120q42-18 86-6 30-26 74-10 38-8 66 16H360z" />
              <path d="M620 82q38-16 74-4 28-20 62-6 32-6 58 14H620z" />
            </g>
          </svg>
          {night && (
            <span className="scene-stars-layer">
              {STARS.map(([left, top, size], i) => (
                <i key={i} className="glint" style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, animationDelay: `-${i * 0.4}s` }} />
              ))}
            </span>
          )}
          {edition === "th" && (
            <span className="scene-lanterns-layer">
              {LANTERNS.map(([left, top, scale, delay], i) => (
                <i key={i} className="lantern-orb" style={{ left: `${left}%`, top: `${top}%`, transform: `scale(${scale})`, animationDelay: `${delay}s` }} />
              ))}
            </span>
          )}
        </>
      )}
    </div>
  );
}

export function CountryScene({ edition, scene }: Art) {
  return (
    <div className="country-scene-wrap">
      <SceneArtwork edition={edition} scene={scene} live />
    </div>
  );
}


"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { Edition } from "@/lib/editions";

gsap.registerPlugin(useGSAP);

type ArtworkProps = {
  edition: Edition;
  scene: string;
  className?: string;
};

const stars = [
  [74, 112, 2], [164, 208, 1.5], [260, 86, 1], [348, 164, 2], [452, 74, 1.5],
  [560, 218, 1], [664, 116, 2], [760, 58, 1], [852, 184, 1.5], [956, 96, 1],
  [1060, 52, 2], [1170, 142, 1], [1288, 82, 1.5], [1370, 212, 1], [1210, 278, 2],
  [92, 342, 1], [228, 286, 1.5], [516, 326, 1], [716, 282, 1.5], [1332, 348, 2],
] as const;

function Stars() {
  return <g className="scene-stars" data-intro>{stars.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#fff8dc" opacity={0.18 + (r / 10)} />)}</g>;
}

function EiffelTower({ x = 1020, y = 250, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} data-intro>
      <path d="M0 390H210L132 302 105 120 82 0 58 120 32 302Z" fill="#ffb65c" />
      <path d="M82 0L58 120 32 302 0 390H62L82 190Z" fill="#ff7b54" opacity={0.72} />
      <path d="M42 282H122M52 220H112M62 150H102M24 330H140" stroke="#ffe7ae" strokeWidth={10} />
      <path d="M52 390Q82 328 112 390" fill="#142b55" />
      <circle cx={82} cy={-8} r={7} fill="#9be0ff" className="scene-beacon" />
    </g>
  );
}

function Torii({ x = 960, y = 310, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} data-intro>
      <path d="M0 28L250 0 262 34 8 62Z" fill="#ff6b57" />
      <path d="M28 74H232V102H28Z" fill="#ff9a62" />
      <path d="M50 92H82V340H50ZM178 92H210V340H178Z" fill="#e84b45" />
      <path d="M34 326H96V344H34ZM164 326H226V344H164Z" fill="#ffd166" />
      <path d="M-30 350Q130 290 290 350V400H-30Z" fill="#173c59" />
      <path d="M42 170Q130 110 218 170" stroke="#ffd166" strokeWidth={5} fill="none" strokeDasharray="4 12" className="route-flow" />
    </g>
  );
}

function WorldArt({ scene }: { scene: string }) {
  const buildings = [
    [590, 500, 118, 240, "#ffde59"],
    [716, 430, 136, 310, "#ff9b84"],
    [860, 520, 104, 220, "#fffdf7"],
    [972, 460, 128, 280, "#70ddb0"],
    [1108, 505, 112, 235, "#ffde59"],
    [1228, 400, 142, 340, "#ff9b84"],
  ] as const;

  return (
    <>
      <rect width={1440} height={900} fill="#80d8f7" />
      <circle cx={1168} cy={142} r={112} fill="#ffde59" data-intro />
      <circle cx={1168} cy={142} r={154} fill="none" stroke="#fffdf7" strokeWidth={4} strokeDasharray="10 16" className="orbit-spin" opacity={0.72} />
      <Cloud x={650} y={124} scale={1.25} className="cloud-drift" />
      <Cloud x={1210} y={300} scale={0.82} className="cloud-drift cloud-reverse" />

      <g transform="translate(720 138)" className="hot-air-balloon" data-intro>
        <path d="M78 0C22 0-8 42 4 94c10 43 46 74 74 108 28-34 64-65 74-108C164 42 134 0 78 0Z" fill="#ff7a66" stroke="#111a46" strokeWidth={5} />
        <path d="M78 4C50 26 42 74 50 112c6 31 18 58 28 82 10-24 22-51 28-82 8-38 0-86-28-108Z" fill="#ffde59" />
        <path d="M52 174l12 42h28l12-42M62 216h32l-6 30H68Z" fill="#fffdf7" stroke="#111a46" strokeWidth={5} strokeLinejoin="round" />
      </g>

      {scene === "orbit" && (
        <g transform="translate(916 168) scale(0.88)" data-intro>
          <circle cx={260} cy={260} r={238} fill="#3155d9" stroke="#111a46" strokeWidth={6} />
          <ellipse cx={260} cy={260} rx={238} ry={92} fill="none" stroke="#80d8f7" strokeWidth={4} opacity={0.7} />
          <ellipse cx={260} cy={260} rx={96} ry={238} fill="none" stroke="#80d8f7" strokeWidth={4} opacity={0.58} />
          <path d="M105 160l44-48 52 8 28 34-22 34 18 44-38 42-52-20-18-44-34-12zM300 114l58-28 76 36 34 58-28 22-38-12-24 38-52-16-20-42zM292 272l54-28 52 30 20 68-42 86-48 26-26-64-42-52zM112 330l52 18 34 58-28 62-46-38-34-64z" fill="#70ddb0" stroke="#111a46" strokeWidth={3} strokeLinejoin="round" />
          <g className="orbit-spin">
            <ellipse cx={260} cy={260} rx={310} ry={122} fill="none" stroke="#ffde59" strokeWidth={5} strokeDasharray="10 14" />
            <circle cx={568} cy={260} r={15} fill="#ff7a66" stroke="#111a46" strokeWidth={4} />
          </g>
          <path d="M116 210Q260 20 424 190M140 366Q302 504 448 322" stroke="#fffdf7" strokeWidth={4} fill="none" strokeDasharray="10 14" className="route-flow" />
          <circle cx={116} cy={210} r={11} fill="#ff7a66" className="scene-pulse" />
          <circle cx={424} cy={190} r={11} fill="#ffde59" className="scene-pulse" />
        </g>
      )}

      {scene === "paris" && <EiffelTower x={1000} y={176} scale={1.35} />}
      {scene === "kyoto" && <Torii x={952} y={250} scale={1.28} />}
      {scene === "orbit" && <EiffelTower x={1200} y={360} scale={0.72} />}

      <g data-intro>
        {buildings.map(([x, y, width, height, color], index) => (
          <g key={x}>
            <rect x={x} y={y} width={width} height={height} fill={color} stroke="#111a46" strokeWidth={5} />
            <path d={`M${x - 8} ${y}h${width + 16}v28H${x - 8}Z`} fill={index % 2 ? "#3155d9" : "#fffdf7"} stroke="#111a46" strokeWidth={5} />
            {Array.from({ length: 3 }, (_, row) => (
              <g key={row}>
                <rect x={x + 18} y={y + 52 + row * 54} width={25} height={28} rx={4} fill="#3155d9" />
                <rect x={x + width - 43} y={y + 52 + row * 54} width={25} height={28} rx={4} fill="#3155d9" />
              </g>
            ))}
          </g>
        ))}
      </g>

      <path d="M0 758Q330 720 660 770T1440 738V900H0Z" fill="#111a46" data-intro />
      <path d="M0 820Q360 770 740 832T1440 794" stroke="#ffde59" strokeWidth={6} strokeDasharray="28 22" fill="none" className="route-flow" />
      <g transform="translate(710 716)" className="world-scooter" data-intro>
        <circle cx={34} cy={72} r={23} fill="#111a46" stroke="#fffdf7" strokeWidth={6} />
        <circle cx={150} cy={72} r={23} fill="#111a46" stroke="#fffdf7" strokeWidth={6} />
        <path d="M34 66l42-52h46l28 52M70 24h74l24 42H74Z" fill="#ff7a66" stroke="#111a46" strokeWidth={6} strokeLinejoin="round" />
        <path d="M120 14l18-34h28M148-20l22 12" stroke="#111a46" strokeWidth={7} strokeLinecap="round" />
        <rect x={62} y={-2} width={52} height={24} rx={12} fill="#ffde59" stroke="#111a46" strokeWidth={5} />
      </g>
    </>
  );
}

function Cloud({ x, y, scale = 1, className = "" }: { x: number; y: number; scale?: number; className?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} className={className} data-intro>
      <ellipse cx={90} cy={34} rx={90} ry={30} fill="#fff4e8" opacity={0.14} />
      <circle cx={58} cy={24} r={30} fill="#fff4e8" opacity={0.14} />
      <circle cx={112} cy={12} r={40} fill="#fff4e8" opacity={0.14} />
    </g>
  );
}

function BigBen({ x = 1080, y = 210, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} data-intro>
      <path d="M58 0L72 54H44Z" fill="#f2b84b" />
      <path d="M36 54H80V94H36Z" fill="#b98048" />
      <path d="M24 94H92V290H24Z" fill="#d99a59" />
      <path d="M24 94H58V290H24Z" fill="#b98048" opacity={0.7} />
      <circle cx={58} cy={140} r={25} fill="#fff3cf" stroke="#543b3b" strokeWidth={5} />
      <path d="M58 140V124M58 140L72 148" stroke="#543b3b" strokeWidth={4} strokeLinecap="round" />
      <path d="M38 190H78M38 224H78M38 258H78" stroke="#fff3cf" strokeWidth={6} strokeDasharray="8 8" />
      <path d="M8 290H108V314H8Z" fill="#f2b84b" />
    </g>
  );
}

function TowerBridge({ x = 660, y = 420, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} data-intro>
      <path d="M0 210H620V238H0Z" fill="#d9b169" />
      <path d="M84 40H154V220H84ZM466 40H536V220H466Z" fill="#e8c07a" />
      <path d="M74 40H164L154 0H84ZM456 40H546L536 0H466Z" fill="#c42033" />
      <path d="M104 78H134V112H104ZM486 78H516V112H486Z" fill="#233c5a" />
      <path d="M154 80Q310 210 466 80M154 112Q310 242 466 112" stroke="#f6dfac" strokeWidth={6} fill="none" />
      <path d="M0 118Q42 160 84 118M536 118Q578 160 620 118" stroke="#f6dfac" strokeWidth={6} fill="none" />
      <path d="M238 210L310 150 382 210" fill="#c42033" opacity={0.9} />
      <path d="M0 240Q310 210 620 240V300H0Z" fill="#1c4f68" />
    </g>
  );
}

function LondonBus({ x = 0, y = 0 }) {
  return (
    <g transform={`translate(${x} ${y})`} className="london-bus">
      <path d="M0 0Q0-16 18-16H136Q154-16 154 0V70H0Z" fill="#c42033" />
      <path d="M14-4H140V26H14Z" fill="#f8dfae" />
      <path d="M14 34H140V52H14Z" fill="#f8dfae" />
      <path d="M34-4V26M62-4V26M90-4V26M118-4V26M42 34V52M76 34V52M110 34V52" stroke="#273449" strokeWidth={5} />
      <circle cx={34} cy={70} r={15} fill="#17202e" /><circle cx={122} cy={70} r={15} fill="#17202e" />
      <circle cx={34} cy={70} r={6} fill="#f2b84b" /><circle cx={122} cy={70} r={6} fill="#f2b84b" />
    </g>
  );
}

function LondonArt({ scene }: { scene: string }) {
  return (
    <>
      <rect width={1440} height={900} fill="#b9a8f4" />
      <circle cx={1180} cy={160} r={90} fill="#f2b84b" opacity={0.78} />
      <Stars />
      <Cloud x={680} y={120} scale={1.5} className="cloud-drift" />
      <Cloud x={1120} y={260} scale={0.9} className="cloud-drift cloud-reverse" />
      <g className="london-rain" opacity={0.24}>
        {Array.from({ length: 18 }, (_, i) => <path key={i} d={`M${520 + i * 54} ${120 + (i % 4) * 36}l-18 54`} stroke="#cce7f2" strokeWidth={3} />)}
      </g>
      <path d="M520 560L560 420H600L620 560M660 560V380H710V560M760 560V440H820V560M1240 560V390H1300V560M1330 560V450H1390V560" fill="#3b2d3b" data-intro />
      {scene === "westminster" ? <BigBen x={1030} y={180} scale={1.3} /> : <BigBen x={1130} y={250} scale={0.9} />}
      <TowerBridge x={scene === "tower-bridge" ? 690 : 740} y={scene === "tower-bridge" ? 360 : 440} scale={scene === "tower-bridge" ? 1.05 : 0.82} />
      <path d="M0 730Q420 680 760 750T1440 720V900H0Z" fill="#182f45" data-intro />
      <path d="M0 790Q420 740 760 810T1440 780" stroke="#f2b84b" strokeWidth={4} fill="none" opacity={0.36} className="route-flow" />
      <g transform="translate(610 710)"><LondonBus /></g>
    </>
  );
}

function YellowCab({ x = 0, y = 0 }) {
  return (
    <g transform={`translate(${x} ${y})`} className="new-york-cab">
      <path d="M0 34L22 8H54L74-12H130L154 10H184Q198 10 198 26V58H0Z" fill="#ffc83d" />
      <path d="M74-4H126L144 14H62Z" fill="#bfe9ff" />
      <path d="M18 34H182" stroke="#151a3a" strokeWidth={6} strokeDasharray="14 8" />
      <circle cx={44} cy={58} r={17} fill="#151a3a" /><circle cx={156} cy={58} r={17} fill="#151a3a" />
      <circle cx={44} cy={58} r={7} fill="#fff3cf" /><circle cx={156} cy={58} r={7} fill="#fff3cf" />
    </g>
  );
}

function Liberty({ x = 1080, y = 230, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} data-intro>
      <path d="M78 0L88 34 74 52 62 34Z" fill="#ffd76e" className="scene-beacon" />
      <path d="M68 48L96 120 84 210H38L52 120Z" fill="#63c5a5" />
      <path d="M52 86L10 42 22 30 68 62M86 92L124 56" stroke="#63c5a5" strokeWidth={16} strokeLinecap="round" />
      <circle cx={68} cy={48} r={20} fill="#7ad7b5" />
      <path d="M42 28L52 4 62 24 70 0 78 24 94 6 90 32" fill="#7ad7b5" />
      <path d="M28 210H98V236H28ZM12 236H114V258H12Z" fill="#e8c07a" />
    </g>
  );
}

function Pizza({ x = 0, y = 0, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} className="pizza-float" data-intro>
      <path d="M0 0L150 42 38 168Z" fill="#ffd76e" stroke="#ff8a5c" strokeWidth={10} strokeLinejoin="round" />
      <path d="M0 0L150 42" stroke="#e23a2e" strokeWidth={20} strokeLinecap="round" />
      <circle cx={54} cy={48} r={14} fill="#e23a2e" /><circle cx={82} cy={84} r={12} fill="#e23a2e" /><circle cx={42} cy={106} r={11} fill="#63c5a5" />
    </g>
  );
}

function NewYorkArt({ scene }: { scene: string }) {
  const buildings = [
    [660, 360, 90, 300], [760, 280, 110, 380], [880, 400, 76, 260], [970, 220, 120, 440],
    [1100, 330, 82, 330], [1190, 260, 110, 400], [1310, 390, 74, 270],
  ] as const;
  return (
    <>
      <rect width={1440} height={900} fill="#80d8f7" />
      <circle cx={1130} cy={240} r={170} fill="#ff8a5c" opacity={0.9} />
      <circle cx={1130} cy={240} r={220} fill="none" stroke="#ffc83d" strokeWidth={4} strokeDasharray="10 18" className="orbit-spin" opacity={0.55} />
      <Stars />
      <Cloud x={620} y={150} scale={1.2} className="cloud-drift" />
      <g data-intro>
        {buildings.map(([x, y, w, h], i) => <g key={x}>
          <rect x={x} y={y} width={w} height={h} fill={i % 2 ? "#1a2867" : "#243d83"} />
          {Array.from({ length: 4 }, (_, row) => <path key={row} d={`M${x + 14} ${y + 30 + row * 48}h${w - 28}`} stroke={i % 3 === 0 ? "#ffc83d" : "#8ecbff"} strokeWidth={10} strokeDasharray="8 12" opacity={0.72} />)}
        </g>)}
        <path d="M1000 220L1030 110 1060 220Z" fill="#ffc83d" />
      </g>
      {scene === "midtown" && <Liberty x={1120} y={250} scale={1.1} />}
      {scene === "times-square" && <>
        <g data-intro>
          <rect x={760} y={330} width={150} height={110} rx={14} fill="#e23a2e" className="neon-sign" />
          <text x={835} y={402} textAnchor="middle" fill="#fff8e8" fontSize={52} fontWeight={800}>NYC</text>
          <rect x={1180} y={420} width={150} height={86} rx={12} fill="#ffc83d" className="neon-sign" />
          <text x={1255} y={478} textAnchor="middle" fill="#151a3a" fontSize={34} fontWeight={800}>OPEN</text>
        </g>
        <Pizza x={1050} y={150} scale={0.9} />
      </>}
      {scene === "brooklyn" && <g data-intro>
        <path d="M540 620H1440V650H540Z" fill="#151a3a" />
        <path d="M700 400H760V630H700ZM1180 400H1240V630H1180Z" fill="#e8c07a" />
        <path d="M760 430Q970 610 1180 430M760 470Q970 650 1180 470M540 460Q620 540 700 460M1240 460Q1320 540 1440 460" stroke="#ffd76e" strokeWidth={5} fill="none" />
      </g>}
      <path d="M0 730Q420 690 760 760T1440 720V900H0Z" fill="#101735" data-intro />
      <g transform="translate(650 720)"><YellowCab /></g>
      <path d="M0 810Q420 760 760 830T1440 790" stroke="#e23a2e" strokeWidth={5} fill="none" opacity={0.5} className="route-flow" />
    </>
  );
}

function TvTower({ x = 1080, y = 100, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} data-intro>
      <path d="M80 170L58 560H102L80 170Z" fill="#e5e5df" />
      <circle cx={80} cy={140} r={68} fill="#ffcf24" />
      <path d="M12 140H148M80 72V208" stroke="#161616" strokeWidth={5} opacity={0.5} />
      <path d="M80 0V76" stroke="#e5e5df" strokeWidth={10} />
      <circle cx={80} cy={0} r={9} fill="#e63946" className="scene-beacon" />
      <path d="M42 560H118V580H42Z" fill="#1d4ed8" />
    </g>
  );
}

function Brandenburg({ x = 720, y = 390, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} data-intro>
      <path d="M0 40H520V86H0Z" fill="#ffcf24" />
      <path d="M40 0H480L440 40H80Z" fill="#e5e5df" />
      {Array.from({ length: 6 }, (_, i) => <g key={i}>
        <path d={`M${48 + i * 80} 86h34v220h-34z`} fill="#e5e5df" />
        <path d={`M${42 + i * 80} 86h46v18h-46zM${42 + i * 80} 288h46v18h-46z`} fill="#1d4ed8" />
      </g>)}
      <path d="M0 306H520V330H0Z" fill="#ffcf24" />
      <path d="M210-30L260-70 310-30 290-30 260-52 230-30Z" fill="#e63946" />
    </g>
  );
}

function BerlinTram({ x = 0, y = 0 }) {
  return (
    <g transform={`translate(${x} ${y})`} className="berlin-tram">
      <path d="M0 0Q0-20 22-20H220Q242-20 242 0V82H0Z" fill="#ffcf24" />
      <path d="M18-4H224V36H18Z" fill="#bfe9ff" />
      <path d="M54-4V36M96-4V36M138-4V36M180-4V36" stroke="#161616" strokeWidth={6} />
      <path d="M0 54H242" stroke="#e63946" strokeWidth={12} />
      <circle cx={48} cy={82} r={15} fill="#161616" /><circle cx={194} cy={82} r={15} fill="#161616" />
      <path d="M70-20L120-70 170-20" stroke="#e5e5df" strokeWidth={5} fill="none" />
    </g>
  );
}

function BerlinArt({ scene }: { scene: string }) {
  return (
    <>
      <rect width={1440} height={900} fill="#ffde59" />
      <circle cx={1160} cy={190} r={180} fill="#ff7a66" opacity={0.9} />
      <rect x={760} y={120} width={220} height={220} fill="#1d4ed8" transform="rotate(12 870 230)" className="bauhaus-float" opacity={0.86} />
      <path d="M1330 280L1430 480H1230Z" fill="#e63946" className="bauhaus-float" opacity={0.9} />
      <g opacity={0.3} data-intro>
        {Array.from({ length: 8 }, (_, i) => <circle key={i} cx={700 + (i % 4) * 42} cy={100 + Math.floor(i / 4) * 42} r={7} fill="#fffdf7" />)}
      </g>
      <path d="M560 620V400H640V620M680 620V330H760V620M1260 620V400H1340V620" fill="#2b2b2b" data-intro />
      {scene === "brandenburg" ? <Brandenburg x={700} y={360} scale={1.05} /> : <Brandenburg x={790} y={440} scale={0.78} />}
      <TvTower x={scene === "berlin" ? 1080 : 1190} y={scene === "berlin" ? 90 : 180} scale={scene === "berlin" ? 1 : 0.75} />
      <path d="M0 750H1440V900H0Z" fill="#101010" data-intro />
      <path d="M0 730H1440" stroke="#e5e5df" strokeWidth={6} strokeDasharray="28 20" className="route-flow" />
      <g transform="translate(620 730)"><BerlinTram /></g>
      {scene === "mitte" && <g data-intro>
        <circle cx={980} cy={250} r={80} fill="#ffcf24" />
        <rect x={900} y={180} width={54} height={54} fill="#1d4ed8" />
        <path d="M1040 170L1100 280H980Z" fill="#e63946" />
      </g>}
    </>
  );
}

export function SceneArtwork({ edition, scene, className = "" }: ArtworkProps) {
  return (
    <svg
      className={`country-scene ${className}`}
      data-edition={edition}
      data-scene={scene}
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      {edition === "world" && <WorldArt scene={scene} />}
      {edition === "uk" && <LondonArt scene={scene} />}
      {edition === "us" && <NewYorkArt scene={scene} />}
      {edition === "de" && <BerlinArt scene={scene} />}
    </svg>
  );
}

export function CountryScene({ edition, scene, paused = false }: ArtworkProps & { paused?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      timeline.current = gsap.timeline({ defaults: { ease: "power3.out" } });
      timeline.current.fromTo(
        root.current?.querySelectorAll("[data-intro]") ?? [],
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 0.75, stagger: 0.07 },
      );
    });
    return () => {
      media.revert();
      timeline.current = null;
    };
  }, { scope: root });

  useEffect(() => {
    if (paused) timeline.current?.pause();
    else timeline.current?.play();
  }, [paused]);

  return <div ref={root} className="country-scene-wrap"><SceneArtwork edition={edition} scene={scene} /></div>;
}

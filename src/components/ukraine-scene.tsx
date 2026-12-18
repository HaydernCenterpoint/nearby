"use client";

import type { CSSProperties } from "react";

type UkraineArtworkProps = { id: string; scene: string; className?: string; live?: boolean };

const range = (count: number) => Array.from({ length: count }, (_, index) => index);
const scatter = (index: number) => ((index * 1031 + index * index * 17 + 719) % 997) / 997;

function Pine({ x, y, scale = 1, color = "#173f43" }: { x: number; y: number; scale?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} fill={color}>
      <path d="M0-92L-19-57H-9L-30-25H-17L-37 2H-5V15H5V2H37L17-25H30L9-57H19Z" />
    </g>
  );
}

function Dome({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M-42 0H42V-75H-42Z" fill="#e8d8b8" />
      <path d="M-48-75H48L36-88H-36Z" fill="#b88c55" />
      <path d="M-29-77Q-26-132 0-151Q26-132 29-77Z" fill="#f4c84c" />
      <path d="M0-151V-177M-10-166H10" stroke="#f7dc78" strokeWidth="4" />
      <path d="M-17 0V-53Q-17-69 0-69Q17-69 17-53V0" fill="#42617a" />
      <path d="M-42-12H42" stroke="#b88c55" strokeWidth="5" />
    </g>
  );
}

function Carpathians({ live }: { live: boolean }) {
  return (
    <>
      <path d="M0 494L132 326 222 394 365 213 502 423 643 282 785 410 912 254 1000 359V652H0Z" fill="#6d91a6" opacity=".66" />
      <path d="M282 326L365 213 432 316 394 292 366 264 344 301 324 288ZM567 350L643 282 704 344 663 324 641 305 619 331 603 319Z" fill="#f3ead8" opacity=".82" />
      <path d="M0 558L147 441 263 488 397 373 536 521 682 405 823 505 921 420 1000 466V682H0Z" fill="#376e73" opacity=".88" />
      <path d="M0 614Q181 512 348 590T655 567Q810 491 1000 568V720H0Z" fill="#24545a" />
      <path d="M96 348L900 498" stroke="#243e50" strokeWidth="3" opacity=".65" />
      <g className="ua-gondola">
        <path d="M0-13V0" stroke="#243e50" strokeWidth="3" />
        <rect x="-24" y="0" width="48" height="34" rx="8" fill="#f2b84b" stroke="#243e50" strokeWidth="3" />
        <rect x="-15" y="7" width="30" height="12" rx="3" fill="#bfe4ec" />
      </g>
      {range(live ? 24 : 12).map((index) => (
        <Pine
          key={index}
          x={18 + index * 43 + scatter(index) * 24}
          y={650 + scatter(index + 20) * 92}
          scale={0.55 + scatter(index + 4) * 0.85}
          color={index % 3 ? "#173f43" : "#1e4b48"}
        />
      ))}
      <g transform="translate(710 598)">
        <path d="M-76 72V0H64V72Z" fill="#c98e61" />
        <path d="M-94 0L-12-66 82 0Z" fill="#704738" />
        <path d="M-18 72V27H18V72" fill="#513b35" />
        <rect x="34" y="22" width="20" height="23" fill="#ffd977" />
        <path d="M45-45V-80" stroke="#704738" strokeWidth="13" />
        <g className="ua-smoke" fill="#f8ead5" opacity=".72">
          <ellipse cx="47" cy="-94" rx="13" ry="9" />
          <ellipse cx="58" cy="-115" rx="18" ry="11" />
          <ellipse cx="76" cy="-137" rx="22" ry="12" />
        </g>
      </g>
      <path d="M0 748Q213 691 420 746T782 724Q906 705 1000 734V860H0Z" fill="#173f43" />
      <g fill="#f2c84d" opacity=".9">
        {range(18).map((index) => <circle key={index} cx={42 + index * 54} cy={758 + scatter(index) * 55} r={3 + scatter(index + 5) * 4} />)}
      </g>
      <g className="ua-birds" fill="none" stroke="#263e4d" strokeWidth="4" strokeLinecap="round">
        <path d="M246 214Q258 202 270 214Q282 202 294 214" />
        <path d="M312 178Q322 168 332 178Q342 168 352 178" />
        <path d="M206 254Q215 246 224 254Q233 246 242 254" />
      </g>
    </>
  );
}

function Kyiv({ id, live }: { id: string; live: boolean }) {
  return (
    <>
      <path d="M0 514Q169 442 338 478T633 449Q801 389 1000 434V610H0Z" fill="#3c6473" />
      <path d="M0 558Q224 500 405 540T728 501Q866 465 1000 488V624H0Z" fill="#294e5e" />
      <g transform="translate(490 474)">
        <Dome x={0} y={0} scale={1.2} />
        <Dome x={128} y={18} scale={0.88} />
        <Dome x={-126} y={30} scale={0.74} />
      </g>
      <g transform="translate(756 454)">
        <path d="M-28 96V-64H28V96Z" fill="#ddc8a7" />
        <path d="M-42-64L0-156 42-64Z" fill="#f0c24c" />
        <path d="M0-156V-190M-9-176H9" stroke="#f6d56d" strokeWidth="4" />
        <path d="M-11 96V-34H11V96" fill="#3b5c70" />
      </g>
      <g fill="#e9c990">
        {range(12).map((index) => <rect key={index} x={52 + index * 75} y={486 + (index % 3) * 20} width="42" height={48 + (index % 4) * 14} />)}
      </g>
      <path d="M0 578H1000V860H0Z" fill={`url(#${id}-ua-river)`} />
      <g stroke="#f6dfad" strokeWidth="3" opacity=".4" className="ua-water-lines">
        {range(live ? 18 : 8).map((index) => <path key={index} d={`M${scatter(index) * 940} ${620 + scatter(index + 9) * 190}h${32 + scatter(index + 3) * 90}`} />)}
      </g>
      <g transform="translate(0 570)">
        <path d="M-40 0H1040" stroke="#243e50" strokeWidth="13" />
        <path d="M-40-10H1040" stroke="#d2b480" strokeWidth="4" />
        {[110, 340, 570, 800].map((x) => <path key={x} d={`M${x} 0V74M${x - 30} 74H${x + 30}`} stroke="#243e50" strokeWidth="9" />)}
        {range(9).map((index) => <circle key={index} className="glint" cx={90 + index * 105} cy={-7} r="4" fill={index % 2 ? "#ffd875" : "#f28b66"} />)}
      </g>
      <g className="ua-boat">
        <path d="M0 682H132L110 700H22Z" fill="#263f50" />
        <path d="M34 680V648H91V680Z" fill="#f4e4c5" />
        <path d="M45 648V626H72V648Z" fill="#d99e62" />
        <path d="M18 710H118" stroke="#f6dfad" strokeWidth="4" opacity=".55" />
      </g>
    </>
  );
}

const houses = [
  { x: 20, width: 150, height: 220, color: "#b77668", roof: "#513b4d" },
  { x: 176, width: 142, height: 286, color: "#d0a66f", roof: "#604557" },
  { x: 324, width: 128, height: 236, color: "#879ca0", roof: "#3e465c" },
  { x: 610, width: 150, height: 258, color: "#c88972", roof: "#4c3c50" },
  { x: 766, width: 132, height: 208, color: "#d3b67c", roof: "#5b4956" },
  { x: 904, width: 120, height: 246, color: "#83969b", roof: "#384253" },
];

function Lviv() {
  return (
    <>
      <path d="M0 654Q185 602 358 642T673 612Q823 568 1000 604V735H0Z" fill="#25364b" />
      {houses.map((house, index) => (
        <g key={house.x} transform={`translate(${house.x} 714)`}>
          <rect width={house.width} height={house.height} y={-house.height} fill={house.color} />
          <path d={`M-10 ${-house.height}L${house.width / 2} ${-house.height - 62} ${house.width + 10} ${-house.height}Z`} fill={house.roof} />
          {range(6).map((window) => (
            <rect
              key={window}
              x={20 + (window % 3) * ((house.width - 40) / 3)}
              y={-house.height + 34 + Math.floor(window / 3) * 72}
              width="22"
              height="36"
              rx="3"
              fill={(window + index) % 3 ? "#f7d98a" : "#344256"}
              className={(window + index) % 3 ? "ua-window" : undefined}
            />
          ))}
          <path d={`M0-10H${house.width}`} stroke="#ead4af" strokeWidth="5" opacity=".45" />
        </g>
      ))}
      <g transform="translate(500 714)">
        <path d="M-60 0V-284H60V0Z" fill="#c8b087" />
        <path d="M-46-284V-388H46V-284Z" fill="#d5c39d" />
        <path d="M-58-388L0-486 58-388Z" fill="#55766d" />
        <path d="M0-486V-522" stroke="#e3c56e" strokeWidth="5" />
        <circle cy="-338" r="25" fill="#f2e6c7" stroke="#3d4b57" strokeWidth="5" />
        <path d="M0-338V-353M0-338L13-330" stroke="#3d4b57" strokeWidth="4" />
        {[-28, 28].map((x) => <path key={x} d={`M${x - 9}-258V-210H${x + 9}V-258Z`} fill="#f6d78a" className="ua-window" />)}
        <path d="M-18 0V-62Q-18-84 0-84Q18-84 18-62V0" fill="#344256" />
      </g>
      <path d="M0 714H1000V860H0Z" fill="#293441" />
      <g stroke="#71808a" strokeWidth="2" opacity=".38">
        {[748, 784, 820].map((y) => <path key={y} d={`M0 ${y}H1000`} />)}
        {range(18).map((index) => <path key={index} d={`M${index * 62} 714L${index * 62 - 60} 860`} />)}
      </g>
      {[90, 290, 710, 910].map((x) => (
        <g key={x} transform={`translate(${x} 736)`}>
          <path d="M0 0V-106" stroke="#17222e" strokeWidth="7" />
          <path d="M-16-106Q0-124 16-106L10-80H-10Z" fill="#f8d98b" className="ua-lamp" />
        </g>
      ))}
      <g className="ua-tram">
        <rect x="0" y="728" width="176" height="66" rx="13" fill="#d9a23e" stroke="#1d2b38" strokeWidth="5" />
        <path d="M14 742H162V766H14Z" fill="#b8d7dc" />
        <path d="M52 728V794M116 728V794" stroke="#1d2b38" strokeWidth="5" />
        <path d="M75 728L97 701H121" stroke="#1d2b38" strokeWidth="4" fill="none" />
        <circle cx="40" cy="800" r="12" fill="#17222e" />
        <circle cx="137" cy="800" r="12" fill="#17222e" />
      </g>
    </>
  );
}

function Viaduct({ id, live }: { id: string; live: boolean }) {
  return (
    <>
      <path d="M0 480L148 324 262 404 412 252 560 426 708 300 856 422 1000 334V624H0Z" fill="#658a8a" opacity=".72" />
      <path d="M0 548Q174 458 350 518T650 488Q818 424 1000 482V650H0Z" fill="#376a65" />
      <path d="M0 632H1000V860H0Z" fill={`url(#${id}-ua-lake)`} />
      <g className="ua-water-lines" stroke="#f5dfac" strokeWidth="3" opacity=".35">
        {range(live ? 15 : 7).map((index) => <path key={index} d={`M${scatter(index + 40) * 960} ${674 + scatter(index + 12) * 135}h${35 + scatter(index) * 80}`} />)}
      </g>
      <g transform="translate(0 512)">
        <path d="M-40 0H1040V28H-40Z" fill="#a58c70" />
        <path d="M-40 0H1040" stroke="#e2c69b" strokeWidth="7" />
        {range(8).map((index) => (
          <g key={index} transform={`translate(${index * 140} 28)`}>
            <path d="M0 0H140V116H0Z" fill="#8b7764" />
            <path d="M26 116V68Q26 24 70 24Q114 24 114 68V116Z" fill="#345e64" />
            <path d="M0 0H140" stroke="#d0b28c" strokeWidth="5" />
          </g>
        ))}
      </g>
      <g className="ua-train">
        <path d="M0 472H328V508H0Z" fill="#263f50" />
        {[0, 82, 164, 246].map((x, index) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <rect x="4" y="462" width="72" height="34" rx={index === 0 ? "12" : "4"} fill={index === 0 ? "#c9553f" : "#e4c37c"} />
            <rect x="15" y="468" width="15" height="12" fill="#b8dce2" />
            <rect x="39" y="468" width="15" height="12" fill="#b8dce2" />
          </g>
        ))}
      </g>
      {range(live ? 20 : 10).map((index) => (
        <Pine key={index} x={24 + index * 51} y={690 + scatter(index + 31) * 93} scale={0.5 + scatter(index) * 0.75} color="#1f4c49" />
      ))}
      <path d="M0 792Q224 742 428 789T777 769Q900 749 1000 770V860H0Z" fill="#204b48" />
    </>
  );
}

export function UkraineArtwork({ id, scene, className = "", live = false }: UkraineArtworkProps) {
  const night = scene === "night";
  const palette = night
    ? ["#0d1d3d", "#4a5473"]
    : scene === "sunset"
      ? ["#365e86", "#efb182"]
      : scene === "golden"
        ? ["#6396a5", "#f2d7a0"]
        : ["#79aac3", "#f3d2ad"];
  const sunX = night ? 770 : scene === "sunset" ? 622 : scene === "golden" ? 282 : 534;
  const sunY = night ? 174 : scene === "sunset" ? 344 : 258;

  return (
    <svg
      className={`country-scene ${className}`}
      data-edition="ua"
      data-scene={scene}
      viewBox="0 0 1000 860"
      preserveAspectRatio={live ? "none" : "xMidYMid slice"}
      aria-hidden="true"
      style={{ "--ua-night": night ? 1 : 0 } as CSSProperties}
    >
      <defs>
        <linearGradient id={`${id}-ua-sky`} x2="0" y2="1">
          <stop stopColor={palette[0]} />
          <stop offset="1" stopColor={palette[1]} />
        </linearGradient>
        <linearGradient id={`${id}-ua-river`} x2="0" y2="1">
          <stop stopColor="#467f91" />
          <stop offset="1" stopColor="#203f59" />
        </linearGradient>
        <linearGradient id={`${id}-ua-lake`} x2="0" y2="1">
          <stop stopColor="#4f8584" />
          <stop offset="1" stopColor="#234c58" />
        </linearGradient>
      </defs>
      <path d="M0 0H1000V860H0Z" fill={`url(#${id}-ua-sky)`} />
      {night && range(live ? 48 : 12).map((index) => (
        <circle
          key={index}
          className="glint"
          cx={scatter(index) * 1000}
          cy={scatter(index + 71) * 390}
          r={1 + scatter(index + 4) * 2}
          fill="#fff4ce"
          style={{ animationDelay: `-${index * 0.27}s` }}
        />
      ))}
      <circle cx={sunX} cy={sunY} r={night ? 48 : 72} fill={night ? "#fff1c9" : "#ffd35e"} opacity=".9" />
      <g className="drifting" fill="#fff0d7" opacity={night ? 0.14 : 0.42}>
        <path d="M-60 184Q54 154 159 178T362 170Q441 152 528 184L318 192 412 204H-60Z" />
        <path d="M604 286Q730 252 820 278T1060 274V310L822 302 905 316H604Z" />
      </g>
      {scene === "dawn" && <Carpathians live={live} />}
      {scene === "sunset" && <Kyiv id={id} live={live} />}
      {scene === "night" && <Lviv />}
      {scene === "golden" && <Viaduct id={id} live={live} />}
    </svg>
  );
}

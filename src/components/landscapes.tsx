"use client";

import { useId } from "react";
import type { Edition } from "@/lib/editions";
import { Hatch, Ink } from "./ink";
import { ParisSketch } from "./paris-sketch";
import { UkraineArtwork } from "./ukraine-scene";

type Art = { edition: Edition; scene: string; className?: string };

// Sky, haze, distant ridge, middle ground, ink, sun.
const inks = {
  world: ["#62a7c4", "#ffedc4", "#76adac", "#428697", "#163e50", "#e48c59"],
  fr: ["#64b4d4", "#ffebc7", "#77b6bf", "#668792", "#374957", "#efaa62"],
  uk: ["#b6c7c1", "#ede4c9", "#98a796", "#74805a", "#244638", "#dfb17d"],
  de: ["#a9bab4", "#f5e2c3", "#80958a", "#486c61", "#183a34", "#d19054"],
  es: ["#d7bea7", "#fae1ba", "#c7926e", "#9c6546", "#515334", "#d07a4a"],
  us: ["#91a5b0", "#f7d4ab", "#c99070", "#ae624b", "#603843", "#d66e49"],
  vn: ["#9bbdb4", "#f0dfb7", "#81a299", "#40756e", "#163f43", "#c7755b"],
  in: ["#caa6a3", "#fbe0c1", "#bd8c81", "#985f55", "#552f41", "#dd9966"],
  th: ["#a6b7ac", "#f5deba", "#929e83", "#607261", "#263e39", "#ce9150"],
};
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
// Stable spacing for the engraved marks, including server-rendered previews.
const scatter = (i: number) => ((i * 1031 + i * i * 17 + 719) % 997) / 997;

function Pine() {
  return <g fill="currentColor">
    <path d="M-1 0L0-106 2 0Z"/>
    {range(12).map(i => <path key={i} transform={`translate(0 ${-104+i*7}) scale(${.14+i*.088} .7)`}
      d="M0-9Q-4 7-19 15L-11 14 -25 24 -13 20 -16 24 -2 16 0 19 7 15 20 20 15 14 24 15Q8 8 0-9"/>)}
  </g>;
}

function Olive() {
  return <g fill="currentColor">
    <path d="M-5 1Q4-24-22-42L-4-32 -7-60 2-34 21-56 7-28 3-18 6 1Z"/>
    {range(20).map(i => <ellipse key={i} cx={scatter(i)*65-32} cy={-39-scatter(i+23)*24} rx={7+scatter(i+9)*10} ry={8+scatter(i+3)*7} opacity={.63+scatter(i)*.37}/>)}
  </g>;
}

function Riverboat() {
  return (
    <g className="sailing" transform="translate(0 0)">
      <path d="M400 681h248l-27 19H422Z" fill="var(--deep)"/>
      <path d="M422 680v-24h171v-14h25v38Z" fill="#edd7b6"/>
      <path d="M427 666h162" stroke="var(--deep)" strokeWidth="11" strokeDasharray="14 4"/>
      <path d="M394 702H645L500 711Z" fill="var(--deep)" opacity=".52"/>
    </g>
  );
}

function Castle({ spain }: { spain: boolean }) {
  return <g transform="translate(680 468)">
    <path d="M-337 188L-190 6 -61-27 106-20 244 92 351 96V281H-324Z" fill="var(--mid)"/>
    {[-154,-98,-43,8,60,112,168].map((x,i) => {
      const y = spain ? [-89,-65,-138,-96,-102,-69,-118][i] : [-93,-181,-143,-171,-231,-121,-106][i];
      return <g key={i} transform={`translate(${x} ${y})`}>
        <path d={`M-32 0H32V${-y+20}H-32Z`} fill={spain ? "#cb8c62" : "#f2dfbc"}/>
        <path d={`M14 0H32V${-y+20}H14Z`} fill="var(--mid)" opacity=".7"/>
        {spain ? <path stroke="#c28758" strokeWidth="13" strokeDasharray="8 4" d="M-32-4H32"/> :
          <path fill="var(--deep)" d={i%2 || i===4 ? "M-38 0L-12-57 -9-74 0-125 9-74 12-57 38 0Z" : "M-40 0L-13-41 17-41 40 0Z"}/>}
        <path d="M-32 4H32M-32 43H32" stroke="#9a7354" strokeWidth="3"/>
        {range(4).map(j => <path key={j} d={`M${j*13-24} 17v14m0 20v15`} stroke="var(--deep)" strokeWidth="5"/>)}
      </g>;
    })}
  </g>;
}

function Highlands({ id, edition, small }: { id: string; edition: Edition; small: boolean }) {
  return <>
    <Castle spain={edition==="es"}/>
    {range(3).map(layer => <g key={layer} color={layer === 2 ? "var(--deep)" : "var(--mid)"} opacity={.44+layer*.26}>
      <path fill="currentColor" d={`M-50 900 ${range(105).map(i => {
        const y = 490+layer*104+Math.sin(i*.105+layer*3)*52+Math.cos(i*.046+layer)*63;
        return `L${i*11-50} ${y.toFixed(2)}`;
      }).join(" ")} V950H-50Z`}/>
      {range(small ? 23 : 110).map(i => {
        const x = (i+scatter(i)*.85)*105/(small ? 23 : 110);
        const y = 490+layer*104+Math.sin(x*.105+layer*3)*52+Math.cos(x*.046+layer)*63;
        return <use key={i} href={`#${id}-tree`} transform={`translate(${x*11-50} ${(y+6).toFixed(2)}) scale(${(.23+scatter(i+12)*.55)*(layer+1)*.67})`}/>;
      })}
    </g>)}
    {edition === "de" && <path d="M110 673Q415 622 713 660T1040 639Q789 689 555 681T110 673" fill="#f2e8d5" opacity=".3" className="drifting"/>}
  </>;
}

function TajMahal() {
  return <g transform="translate(650 582)" fill="#f4e3cd" stroke="#a87870" strokeWidth="1.6">
    <path d="M-306-15H306V0H-306ZM-159-16V-141H159V-16M-82-141V-185H82V-141Z"/>
    <path d="M-76-184C-137-271-11-297 0-348C11-297 137-271 76-184Z"/>
    <path d="M0-348Q-15-307-60-274T-76-184H-26Q-64-250 0-348" fill="#cfada2" stroke="none"/>
    <path d="M0-344V-382M-81-181H81" strokeWidth="4"/>
    <path d="M-67-16V-169H67V-16M-54-16V-100Q-54-125 0-150Q54-125 54-100V-16" fill="#ddbca7"/>
    <path d="M-44-16V-88Q-44-114 0-135Q44-114 44-88V-16" fill="var(--mid)"/>
    <path d="M-17-16V-55Q-17-67 0-78Q17-67 17-55V-16" fill="var(--deep)"/>
    {[-1,1].map(dir => <g key={dir} transform={`scale(${dir} 1)`}>
      <path d="M88-141V-184H145V-141ZM87-186Q73-207 116-238Q159-207 146-186Z"/>
      {[96,116,136].map(x => <path key={x} d={`M${x} -147v-29`} strokeWidth="9"/>)}
      {[92,132].map(x => <g key={x} transform={`translate(${x} 0)`}>
        {[-73,-22].map(y => <path key={y} d={`M-13 ${y}v-29l13-12 13 12v29Z`} fill="var(--mid)"/>)}
      </g>)}
      {[194,269].map((x,i) => <g key={x} transform={`translate(${x} -16) scale(${i ? 1 : .78})`}>
        <path d="M-15 0L-10-240H10L15 0ZM-14-240V-267H14V-240ZM-15-268Q-23-280 0-300Q23-280 15-268Z"/>
        <path d="M-18-78H18M-16-153H16M-17-237H17M0-298V-309" strokeWidth="5"/>
      </g>)}
    </g>)}
    <path d="M-262 10H262L387 285H-450Z" fill="#596351" stroke="none"/>
    <path d="M-50 11H50L198 286H-198Z" fill="#ccb6a1"/>
    <path d="M-43 13H43L166 285H-166Z" fill="#70939a"/>
    <path className="ripple" d="M-35 42H43M-59 98H14M-22 142H79M-7 169H96" stroke="#f7e2bf" strokeWidth="4"/>
    {[-1,1].map(dir => range(6).map(i => <path key={`${dir}-${i}`} transform={`translate(${dir*(75+i*47)} ${24+i*44}) scale(${.32+i*.18})`} d="M0 0Q-43-34 0-158Q43-34 0 0" fill="var(--deep)" stroke="none"/>))}
  </g>;
}

function Temple() {
  return <g fill="var(--mid)" transform="translate(673 579)">
    <path d="M-295 5l55-18 43-5 56-8 297-3 47 10 148 13v14H-295"/>
    {[-174,-100,0,108,170].map((x,i) => <g key={x} transform={`translate(${x} ${-10-i%2*15}) scale(${i===2 ? 1.4 : .82})`}>
      <path d="M-43 0v-82h86V0"/>
        {range(3).map(j => <path key={j} transform={`translate(0 ${-76-j*26}) scale(${1-j*.19})`} d="M-65-19Q-53 5 0-62Q48 1 65-19L57 0H-57Z" stroke="#d5af72" strokeWidth="2"/>)}
        <path d="M-6-156L0-210 6-156Z"/>
      <path d="M-43-74H43M-43-28H43" stroke="#f9ce97" strokeWidth="3"/>
      {[-28,-14,0,14,28].map(a => <path key={a} transform={`translate(${a} -34)`} d="M-4 0V-22Q-4-29 0-31Q4-29 4-22V0" fill="var(--deep)"/>)}
    </g>)}
    <path d="M-170 0v-51h325V0Z" fill="var(--deep)"/>
    {range(19).map(i => <path key={i} transform={`translate(${i*17-159} 0)`} d="M-5 0V-28Q-5-36 0-39Q5-36 5-28V0" fill="#efbc79" opacity={.25+scatter(i)*.75}/>)}
  </g>;
}

function Cliffs({ edition }: { edition: Edition }) {
  if (edition === "vn") return <>
    {[[-10,245],[262,152],[371,253],[756,214],[874,354]].map(([x,h],i) =>
      <g transform={`translate(${x} 586) scale(${h/270})`} key={x} fill={i%2 ? "var(--mid)" : "var(--deep)"}>
        <path d="M-190 0l20-41 21-7 17-90 18-23 5-36 18-17 16 6 11 39 22-20 14-58 16-20 15-3 11 13 13-4 19 27 14 120 14 30 12-49 14-11 14 7 20 111 35 28Z"/>
        {range(23).map(j => <path key={j} opacity={scatter(j)*.34} fill="#b0c9ad" d={`M${j*3-24} ${-235+Math.abs(j-9)*4}l${2+scatter(j)*9} 54 -5 ${scatter(j+1)*113}Z`}/>)}
      </g>)}
  </>;
  if (edition === "uk") return <>
    <path fill="var(--mid)" d="M457 585l25-50 94-8 39-54 114-13 49-21 49 14 118-46 80-6v202Z"/>
    <path fill="#f7e9d0" d="M608 500l58-14 60-3 64-22 17 30 44-3 26 39 73 11 24 57H584Z"/>
    {range(26).map(i => <path key={i} d={`M${618+i*12} ${(501+Math.sin(i*.33)*14).toFixed(2)}l${scatter(i)*23} 91h-32Z`} fill="#84735c" opacity={.06+scatter(i)*.2}/>)}
    <g transform="translate(768 448)">
      <path fill="#faf0d9" d="M-26 0l13-130h26L26 0Z"/>
      <path fill="#923e30" d="M-20-60l3-32h34l3 32Z"/>
      <path fill="#102e32" opacity=".34" d="M4-130h9L26 0H10Z"/>
      <path fill="var(--deep)" d="M-21-126v-6h42v6M-17-133v-22L0-170l17 15v22M-4 0v-23h8V0"/>
      <path stroke="#ffdd91" strokeWidth="13" d="M-12-144H12" className="glint"/>
      <path stroke="var(--deep)" d="M-22-131v-12h44v12M0-168v-16"/>
    </g>
  </>;
  if (edition === "us") return <>
    {[[315,530,.62],[629,520,1],[929,540,1.26]].map(([x,y,s]) =>
      <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
        <path fill="var(--mid)" d="M-239 111L-89 7 -75-34 -67-159 -56-171 -48-209 25-207 29-189 43-188 54-66 76-46 85-137 97-143 107-59 133-2 296 120Z"/>
        <path fill="var(--deep)" opacity=".65" d="M-12-207h37l4 18 14 1 11 122 22 20 9-91 12-6 10 84 26 57L246 90 84 52 19-5Z"/>
        {range(17).map(i => <path key={i} fill="#f2b578" opacity=".45" d={`M${-48+i*4} ${-190+scatter(i)*34}l-6 ${scatter(i+10)*140} 10-86Z`}/>)}
      </g>)}
    <path d="M0 582Q293 534 568 595T1000 562V900H0Z" fill="var(--mid)"/>
    <path d="M190 760Q504 609 832 666L516 651 841 610 598 660Z" fill="#f6c999" opacity=".75"/>
  </>;
  return <>
    <path fill="var(--mid)" d="M0 616V377L112 430 198 396 216 402 264 372 283 389 306 383 365 438 396 446 437 473 526 510 583 552 656 577 728 548 774 500 852 449 900 356 950 342 1000 292V620Z"/>
    <path fill="#ffeccc" opacity=".7" d="M742 539l107-91 50-90 51-15 50-50-25 75-24-4-61 72 17-49-32 58-16 8Z"/>
    <path fill="var(--deep)" d="M0 424Q251 420 337 509L471 557 557 578H0ZM666 581L794 527 832 475 882 453 939 425 1000 353V605Z"/>
  </>;
}

function Sail({ junk }: { junk: boolean }) {
  return <g transform="translate(645 680)">
    <g className="sailing">
      <path d="M-110 0Q-26 14 112-7L88 16Q18 24-78 17Z" fill="var(--deep)"/>
      <path d="M-96 3Q0 18 99-3" stroke="#d7a060" strokeWidth="3" fill="none"/>
      <path d="M0 3V-206M-90 0H73" stroke="var(--deep)" strokeWidth="3"/>
      {junk ? <>
        <path d="M-6-191Q-104-151-84-22L-6-11ZM4-165Q97-111 88-36L4-12Z" fill="#a94f32"/>
        {range(8).map(i => <path key={i} d={`M-5 ${-183+i*23}l${(-34-Math.sin(i*.24)*44).toFixed(2)} ${28-i*6}M4 ${-150+i*19}l${24+i*8} ${22-i*6}`} stroke="#5e3125" strokeWidth="2"/>)}
      </> : <>
        <path d="M-6-200Q-22-111-92-17L-6-9Z" fill="#fff6dc"/>
        <path d="M-6-200L-6-9 -21-11Q-11-82-6-200" fill="#cfb994"/>
        <path d="M6-175Q69-94 87-20L6-10Z" fill="#b55b3e"/>
        <path d="M7-173L7-12 23-15Z" fill="#ecab75"/>
        <path d="M-1-200l-43 9 43 3Z" fill="#984933"/>
      </>}
      {range(11).map(i => <path key={i} d={`M${-75+scatter(i)*46} ${23+i*5}h${114-i*8}l-27 3Z`} fill="var(--deep)" opacity={.62-i*.05}/>)}
    </g>
  </g>;
}

function Sprig({ x, angle, size }: { x: number; angle: number; size: number }) {
  return <g transform={`translate(${x} 884) rotate(${angle}) scale(${size})`}>
    <g className="sway">
      <path d="M0 0Q-58-137 0-316" fill="none" stroke="currentColor" strokeWidth="3"/>
      {range(13).map(i => <g key={i} transform={`translate(${(-28*Math.sin(i*.218)).toFixed(2)} ${-302+i*21}) scale(${i%2 ? -1 : 1} 1)`}>
        <path d="M0 0Q8-51 70-70Q57-18 0 0" fill="currentColor"/>
        <path d="M0 0L56-58" stroke="#f5e4be" opacity=".35"/>
      </g>)}
    </g>
  </g>;
}

function Shore({ edition, id }: { edition: Edition; id: string }) {
  if (edition === "de") return <>{[900,840,975].map((x,i) => <use key={x} href={`#${id}-tree`} transform={`translate(${x} 820) scale(${3+i*1.1})`}/>)}</>;
  if (edition === "fr") return <g fill="currentColor">
    <path d="M796 860V761L1000 705V860ZM0 842L450 773 622 860Z"/>
    <g transform="translate(906 749)">
      <path d="M-16 0l9-42 4-219h6l4 219 9 42ZM-26-327h52l-6 9h-40ZM-25-328l25-25 25 25"/>
      <path d="M-20-318H20L12-271H-12Z" stroke="currentColor" strokeWidth="5" fill="#f5d194"/>
      <path d="M0-356V-268M-17-266H17" stroke="currentColor" strokeWidth="4"/>
      <circle className="glint" cy="-295" r="9" fill="#fff8d6"/>
    </g>
    {range(9).map(i => <path key={i} transform={`translate(${790+26*i} ${762-7*i})`} d="M0 0v-51h5V0ZM0-48v-5l27-7v5Z"/>)}
  </g>;
  if (edition === "us") return <g fill="currentColor">
    <path d="M0 831L299 707 456 791 548 788 696 831 846 729 917 728 936 676 1000 635V863H0Z"/>
    {[898,954,371].map((x,i) => <path key={x} transform={`translate(${x} 773) scale(${[.65,1,.35][i]})`} d="M-11 0v-93Q-59-94-59-132v-43a9 9 0 1 1 18 0v40q0 18 30 19v-121a12 12 0 1 1 24 0v84q27 0 27-19v-34a9 9 0 1 1 18 0v43q0 32-45 33V0Z"/>)}
  </g>;
  if (edition === "uk") return <g fill="currentColor">
    {range(38).map(i => <g key={i} transform={`translate(${710+i*9} 858) rotate(${-12+scatter(i)*36}) scale(${.5+scatter(i+32)})`}>
      <path d="M0 0Q-10-96-44-147Q-1-101 3 0M0-11Q7-83 40-118Q13-64 7 0"/>
      <path stroke="currentColor" fill="none" strokeWidth="2" d="M1 0Q17-124-6-172"/>
      <ellipse cx="-7" cy="-173" rx="3" ry="13" transform="rotate(-16 -7 -173)"/>
    </g>)}
  </g>;
  if (edition === "es") return <g transform="translate(966 764) scale(3.9)">
    <use href={`#${id}-tree`}/>
    {range(18).map(i => <circle key={i} cx={scatter(i)*74-39} cy={-39-scatter(i+23)*23} r="1.7" fill="#cc844a"/>)}
  </g>;
  return <>{[936,891,1000,160,219,285,755].map((x,i) => <Sprig key={x} x={x} angle={[-11,-34,12,30,17,49,36][i]} size={[1.23,.83,1.39,1,.84,.66,.48][i]}/>)}
    {edition === "vn" && <g transform="translate(837 757)" fill="#df9c98">
      {[-70,-48,-24,0,24,48,70].map(a => <path key={a} transform={`rotate(${a})`} stroke="#ac605c" strokeWidth="1.4" d="M0 0Q-38-28 0-89Q38-28 0 0"/>)}
      <ellipse rx="26" ry="7" fill="#bca468"/>
    </g>}
  </>;
}

function PenMarks({ id, edition, water }: {id: string; edition: Edition; water: boolean}) {
  return <g fill="none" stroke="#292d2c" strokeLinecap="round">
    {water && range(90).map(i => <path key={i} transform={`translate(${198+scatter(i)*747} ${598+scatter(i+51)*184})`}
      d={`M0 0l${11+scatter(i+16)*73} -1 -14 2m-21 3l${12+scatter(i)*25} .6`} opacity={.24+scatter(i+14)*.49} strokeWidth={.6+scatter(i+8)}/>)}
    {edition === "world" && <path d="M124 455l134-74 24 18 32-6 61 53 65 32 97 51-113-23-95-49-27-2-39-45ZM727 546l114-94 62-86 35-13 42-25-65 71-52 80Z" fill={`url(#${id})`} opacity=".58"/>}
    {edition === "vn" && <path d="M290 567l36-113 14-106 29-19 15 48 49 181ZM781 579l51-247 28-71 35 29 33 150-23 132Z" fill={`url(#${id})`} opacity=".48"/>}
    {edition === "us" && <path d="M618 314h32l22 145 22 9 15-80 28 142 111 55-127-21-62-26ZM918 282h48l25 213-30 14Z" fill={`url(#${id})`} opacity=".72"/>}
    {edition === "uk" && <path d="M606 502l81-12 30 95-101-2ZM759 455l27 18 35 109-49 2Z" fill={`url(#${id})`} opacity=".55"/>}
    {["in","th","de","es"].includes(edition) && range(34).map(i => <path key={i} d={`M${425+i*14} ${542+scatter(i)*13}l${10+scatter(i)*32} 25m-27-18l12 14`} opacity=".5"/>)}
  </g>;
}

export function SceneArtwork({ edition, scene, className = "", live = false }: Art & {live?: boolean}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  if (edition === "ua") return <UkraineArtwork id={id} scene={scene} className={className} live={live} />;
  const [sky, mist, ridge, mid, deep, sun] = inks[edition];
  const night = scene === "night";
  const sunset = scene === "sunset";
  const trees = edition === "es" || edition === "de";
  const water = !trees && edition !== "us";
  const cx = night ? 525 : sunset ? 482 : ({fr:466,es:724,de:441,uk:530,world:565,us:754,vn:578,in:432,th:806})[edition];
  const cy = night ? 206 : sunset ? 398 : 281;
  return <svg className={`country-scene ${className}`} data-edition={edition} data-scene={scene}
    viewBox="0 0 1000 860" preserveAspectRatio={live ? "none" : "xMidYMid slice"} aria-hidden="true"
    style={{ "--mid": night ? "#425361" : mid, "--deep": night ? "#152d39" : deep } as React.CSSProperties}>
    <defs>
      <Hatch id={`${id}-lines`}/>
      <linearGradient id={`${id}-sky`} x2="0" y2="1">
        <stop stopColor={night ? "#152a47" : sunset ? "#9b8993" : sky}/>
        <stop offset=".56" stopColor={night ? "#a2a3ab" : sunset ? "#f3b081" : mist}/>
        <stop offset="1" stopColor={ridge}/>
      </linearGradient>
      <linearGradient id={`${id}-water`} x2="0" y2="1">
        <stop stopColor={night ? "#718499" : ridge}/><stop offset="1" stopColor="var(--deep)"/>
      </linearGradient>
      <g id={`${id}-tree`}>{edition === "es" ? <Olive/> : <Pine/>}</g>
    </defs>
    <path fill={`url(#${id}-sky)`} d="M0 0H1000V860H0Z"/>
    {night && range(live ? 62 : 8).map(i => <circle key={i} className="glint" cx={scatter(i)*1000} cy={scatter(i+84)*380} r={.8+scatter(i+23)} fill="#fff9e6" style={{animationDelay:`-${i*.31}s`}}/>)}
    <circle cx={cx} cy={cy} r={night ? 53 : 78} fill={night || sunset ? "#fff0ce" : sun} opacity=".82"/>
    <g className="drifting" fill="#fff4d8" opacity={night ? .16 : .59}>
      <path d="M-72 201Q35 199 113 181T254 170Q310 166 349 181Q424 182 518 202L239 196 318 207Z"/>
      <path d="M500 342Q677 333 705 310Q785 304 834 311Q878 262 954 279T1140 312V337L798 330 854 341Z"/>
      <path d="M644 143Q705 144 826 114T1109 135L887 133 962 140Z"/>
    </g>
    <Ink preview={!live}>
    {["world","de","vn"].includes(edition) && <path d="M0 486L187 358 226 389 304 322 402 432 497 400 567 447 706 354 749 386 824 317 965 380 1000 306V618H0Z" fill={night ? "#47546c" : ridge} opacity=".6"/>}
    {edition !== "fr" && edition !== "uk" && <path d="M0 522Q188 408 365 474T645 466Q756 388 861 459L1010 401V615H0Z" fill="var(--mid)" opacity=".61"/>}
    {trees ? <Highlands id={id} edition={edition} small={!live}/> : edition === "th" ? <Temple/> : !["fr","in"].includes(edition) && <Cliffs edition={edition}/>}
    {water && <path d="M0 580H1000V860H0Z" fill={`url(#${id}-water)`}/>}
    {edition === "fr" && <ParisSketch id={id} detail={live}/>}
    {live && <PenMarks id={`${id}-lines`} edition={edition} water={water}/>}
    </Ink>
    {water && <>
      <g className="ripple">
        {range(live ? 128 : 14).map(i => <path key={i} fill={i%3 ? "#fff3d2" : deep} opacity={.13+scatter(i+3)*.27} d={`M${scatter(i)*1040-60} ${582+scatter(i+15)*258}l${scatter(i+64)*126} -2 -19 3Z`}/>)}
        {range(live ? 48 : 9).map(i => <path key={i} d={`M${cx-45+scatter(i)*(48+i*2)} ${583+i*5}h${22+scatter(i+6)*55}l-30 3Z`} fill="#ffe0a7" opacity={.7-i*.012}/>)}
      </g>
      <g className="pen">
        {edition === "fr" && <Riverboat/>}
        {(edition === "world" || edition === "vn") && <Sail junk={edition === "vn"}/>}
      </g>
    </>}
    <g fill={night ? "#f2c990" : "#bd6435"} stroke={night ? "#ffecc6" : "#312d28"} strokeWidth="1.9" strokeLinecap="round" className="flock">
      {[[390,284,1],[343,251,.66],[454,232,.56],[306,303,.5],[378,209,.38]].map(([x,y,s]) =>
        <g key={x} transform={`translate(${x-30} ${y}) scale(${s*1.35})`}><path className="wings" d="M-23-10Q-10-12 0 0Q9-13 24-15Q12-11 3 3L-2 5Q-10-6-23-10Z"/><path d="M-7 1Q-1-2 5 3L11 4 1 6 -4 4Z" fill="#f6dec4"/></g>)}
    </g>
    {edition === "th" && [360,675,843,517,947].map((x,i) => <g key={x} transform={`translate(${x} ${157+i*49}) scale(${.55+i*.1})`}>
      <g className="lantern" style={{animationDelay:`-${i*3}s`}}><path d="M-16-22Q0-30 16-22L10 16H-10Z" fill="#e2a255"/><ellipse cy="15" rx="10" ry="4" fill="#fff4ba"/></g>
    </g>)}
    <g className="pen">
    {edition === "in" ? <TajMahal/> : <>
    <path d="M0 860V687Q152 704 283 771L438 826Q647 840 758 791L925 708 1000 683V860Z" fill="var(--deep)"/>
    <g color="var(--deep)">
      <Shore edition={edition} id={id}/>
    </g>
    </>}
    </g>
  </svg>;
}

export function CountryScene({ edition, scene }: Art) {
  return <div className="country-scene-wrap"><SceneArtwork edition={edition} scene={scene} live/></div>;
}

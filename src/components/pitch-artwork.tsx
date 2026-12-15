import { useId } from "react";
import { Hatch, Ink } from "./ink";

const series = (n: number) => Array.from({ length: n }, (_, i) => i);

function Croissant({ hatch }: {hatch: string}) {
  return <g transform="translate(278 333) rotate(-17)" strokeWidth="2.4">
    <ellipse rx="188" ry="105" fill="#e8eee8" />
    <ellipse rx="175" ry="95" fill="none" stroke="#537a86"/>
    <ellipse rx="149" ry="74" fill="#f9f4dc"/>
    <path d="M-148 29Q-60-40 74-27L149 47Q77 91-148 29Z" fill={hatch} opacity=".54"/>
    {[-1,1].map(side => <g key={side} transform={`scale(${side} 1)`}>
      <path d="M66-40C140-57 169 30 161 52Q131 34 95 27Z" fill="#b45227"/>
      <path d="M63-47Q126-84 139-3L111 39Q96 46 49 8Z" fill="#d98034"/>
      <path d="M20-82Q76-110 101-54L76 12Q63 33 21 10Z" fill="#edac4c"/>
      <path d="M41-76Q96-86 90-41L74-9Q79-63 43-50ZM99-45Q118-50 132-8L112 17Q123-8 99-24Z" fill="#ffd57b" stroke="none"/>
      <path d="M51-79Q82-70 87-53M84-14L99-46M112 25L131-5M132 32L146 17M143 36L153 27M67-3L78-41M69 16L82-12" fill="none"/>
      <path d="M31-1L85-25 68 16 31 11ZM91 22L131 9 111 39Z" fill={hatch}/>
    </g>)}
    <path d="M-57-84Q-34-118 22-104Q59-103 54-75L33 4Q18 20-31 8Z" fill="#d98030"/>
    <path d="M-46-73Q-9-111 44-83L32-47Q4-67-38-41Z" fill="#ffd689" stroke="none"/>
    <path d="M-46-83L-29-9M-36-73L-26-26M38-71L25-20M-31-3Q-5-14 31-6M-24 1H19M-36-86Q-5-104 24-93" fill="none"/>
    {series(13).map(i => <path key={i} d={`M${i*43%173-86} ${26+i*17%36}l4-3 3 4Z`} fill="#b66a35"/>) }
  </g>;
}

function Cafe({ hatch }: {hatch: string}) {
  return <>
    <g transform="translate(547 215) rotate(9)" strokeWidth="2.6">
      <ellipse cy="72" rx="161" ry="69" fill="#f4edd5"/>
      <ellipse cy="71" rx="149" ry="60" fill="none" stroke="#39777e"/>
      <ellipse cx="-18" cy="79" rx="106" ry="35" fill={hatch}/>
      <path d="M79 5Q175-42 158 21Q144 66 68 72L76 56Q147 45 140 10Q137 0 86 21Z" fill="#89b9b5"/>
      <path d="M-104-27Q-95 90-42 98Q0 109 54 94Q103 73 105-28Z" fill="#78a8a8"/>
      <path d="M-95-7Q-58 22-32 16L-13 94Q-72 94-95-7Z" fill="#b2d3bf" stroke="none"/>
      <path d="M95-4Q76 55 4 100Q80 101 95-4Z" fill={hatch}/>
      <ellipse cy="-27" rx="105" ry="40" fill="#fff8dc"/>
      <ellipse cy="-23" rx="94" ry="32" fill="#773c24"/>
      <ellipse cy="-21" rx="87" ry="26" fill="#bb713e"/>
      <path d="M0-2C-122-58-3-46 0-26C28-59 100-45 0-2Z" fill="#fae3b6" stroke="none"/>
      <path d="M-47-30Q-10-26 0-6Q12-25 44-32M-32-36Q-7-35 0-14Q13-35 27-34" stroke="#b06434" fill="none"/>
    </g>
    <Croissant hatch={hatch}/>
    <path d="M119 465L347 455M174 449L339 446M427 355L632 347M547 362L706 350" fill="none"/>
  </>;
}

function Booking({ hatch }: {hatch: string}) {
  return <>
    <g transform="translate(171 126) rotate(-8 180 160)">
      <path d="M-12 20H379V343H-12Z" fill="#38656c"/>
      <path d="M0 0H367V324H0Z" fill="#fff8e5" strokeWidth="2.5"/>
      <path d="M0 1H367V74H0Z" fill="#c46a47"/>
      {series(11).map(i => <path key={i} d={`M${24+32*i} 23q-13-42 1-41q10 2 5 22`} strokeWidth="4" fill="none"/>)}
      {series(35).map(i => <path key={i} transform={`translate(${21+i%7*47} ${93+Math.floor(i/7)*43})`} d="M0 0H40V35H0Z" fill={i===17 ? '#eab87b' : 'none'} opacity=".67"/>)}
      <circle cx="181" cy="196" r="30" stroke="#b44723" fill="none" strokeWidth="4"/>
      <path d="M166 193l12 14 28-33" fill="none" strokeWidth="5"/>
    </g>
    <g transform="translate(543 278) rotate(32)" strokeWidth="2.6">
      <path d="M-52 105L8-172Q30-151 10-6L-22 107Z" fill="#b9c6c6"/>
      <path d="M43 104L-88-169Q-100-95-29 14L16 110Z" fill="#dde2dc"/>
      <path d="M-74-124L17 97H35ZM-19 29L-42 101H-26Z" fill={hatch}/>
      <circle cx="-18" cy="1" r="10" fill="#d59049"/>
      <path d="M-23 6l10-10"/>
      {[-48,41].map(x => <g key={x} transform={`translate(${x} 132)`}><ellipse rx="36" ry="44" fill="#ca9354"/><ellipse rx="24" ry="32" fill="#fff6e1"/></g>)}
    </g>
    <g transform="translate(85 252) rotate(-26)">
      <rect width="63" height="239" rx="12" fill="#713e2a"/>
      {series(30).map(i => <path key={i} d={`M18 ${12+i*7.4}h46`} stroke="#f6dfb8" strokeWidth="3.6"/>)}
    </g>
  </>;
}

export function PitchArtwork({ kind }: { kind: "booking" | "cafe" }) {
  const id = useId().replace(/[^a-z0-9]/gi, '');
  const hatch = `url(#${id})`;
  return <svg className="pitch-art" data-kind={kind} viewBox="0 0 800 540" aria-hidden="true">
    <defs><Hatch id={id}/></defs>
    <rect width="800" height="540" fill="#f8f2e3"/>
    <path d="M42 303L102 160 250 123 350 154 618 70 749 225 697 392 452 434 118 465Z" fill={kind === 'cafe' ? '#e7be92' : '#a7c6c5'} opacity=".48"/>
    <Ink>{kind === 'cafe' ? <Cafe hatch={hatch}/> : <Booking hatch={hatch}/>}</Ink>
    {kind === 'cafe' && <path className="steam-rise" d="M525 161q-21-19 0-44t-6-43M555 152q-20-19 4-45t0-56M582 159q-18-17 5-43" fill="none" stroke="#8d7661" strokeWidth="2.4"/>}
  </svg>;
}

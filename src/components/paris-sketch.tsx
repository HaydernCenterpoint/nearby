import { Hatch } from "./ink";

const series = (n: number) => Array.from({length: n}, (_, i) => i);

function Ironwork() {
  // Outside and inside edges of each tapered leg, measured from the centre.
  const stations = [[0,150,95],[30,132,80],[58,115,68],[86,101,55],[111,90,46],
    [140,79,37],[168,67,30],[197,56,22],[222,48,16],[250,41,12],
    [278,35,9],[304,30,7],[330,25,6],[356,21,5],[382,18,4],[410,15,3],[437,12,2]];
  return <g transform="translate(575 568)" stroke="#392f2a" strokeWidth="1.8" fill="#b96840">
    <path d="M-128 0 Q0-208 128 0L110 0Q0-173-110 0Z" fill="#754432"/>
    <path d="M-94-92L-48-215H48L94-92H68L0-209 -68-92Z" fill="#88523c"/>
    {[-1,1].map(sign => <g key={sign} transform={`scale(${sign} 1)`}>
      <path d="M150 0Q32-169 12-437H2Q15-183 95 0Z" fill="#e59b60" fillOpacity=".83"/>
      {stations.slice(1).map(([y,b,a],i) => {
        const [prev,outer,inner] = stations[i];
        return <g key={i}>
          <path d={`M${inner} ${-prev}L${b} ${-y}H${a}L${outer} ${-prev}Z`} fill="none"/>
          <path d={`M${outer-4} ${-prev}L${b-3} ${-y}M${inner+4} ${-prev}L${a+3} ${-y}`} strokeWidth="3.4" fill="none"/>
          <path d={`M${outer-7} ${-prev}L${b-5} ${-y}`} strokeWidth="1.5" stroke="#fbd398"/>
        </g>;
      })}
      <path d="M87 0H158L152-12H87ZM0-208L61-100M0-206L72-134M0-205L60-164" strokeWidth="2"/>
      {series(10).map(i => <path key={i} d={`M${5+i*3} ${-285-i*14}l-9 15`} opacity=".45"/>)}
    </g>)}
    {series(10).map(i => <path key={i} d={`M${i+3} ${-431+i*20}l${-6-i*2} 20h${9+i*2}l${-6-i*2} -20`} fill="none"/>)}
    {[[102,108],[216,61],[436,19]].map(([y,w]) => <g key={w} transform={`translate(0 ${-y})`}>
      <path d={`M${-w} 0h${2*w}l-4 14h${8-2*w}Z`} fill="#774532"/>
      <path d={`M${-w-3} 2H${w+3}M${-w} -7H${w}`} strokeWidth="3"/>
      <path d={`M${-w} -1H${w}`} strokeDasharray="2 5" strokeWidth="10"/>
      <path d={`M${-w+3} 8H${w-3}`} stroke="#f6ce8c" strokeDasharray="3 5" strokeWidth="4"/>
    </g>)}
    <path d="M-14-445v-15h28v15ZM-9-461l3-11H6l3 11ZM0-472v-26M-5-484H5"/>
    <path d="M-23-439H22M-9-458v14M-2-458v14M6-458v14M12-458v14" strokeWidth="3"/>
  </g>;
}

export function ParisSketch({ id, detail }: {id: string; detail: boolean}) {
  return <g stroke="#463931" strokeWidth="1.4" strokeLinejoin="round" fill="none">
    <defs><Hatch id={`${id}-stone`}/></defs>
    {series(14).map(i => <g key={i} transform={`translate(${85+i*68} ${465+i*27%44})`}>
      <path d="M0 0H70V98H0Z" fill={["#d49a79","#ebcd9a","#f5debb","#d7b3a1"][i%4]}/>
      <path d="M-4 0L7-23H49V-38H56V-23H62L73 0Z" fill="#5c7785"/>
      <path d="M0 3H70M0 28H70M0 32H70M4 51H68M3 54H64"/>
      {series(4).map(j => <path key={j} d={`M${j*16+9} -13v9m0 13v13m0 12v13m0 12v13`} stroke="#52463d" strokeWidth="5"/>)}
    </g>)}
    <Ironwork/>
    <path d="M74 553Q412 563 815 552L1021 571V595H100Z" fill="#d3af84"/>
    <path d="M120 563L785 561M84 588L759 582M126 592H707M160 601L485 599" strokeWidth="2.2"/>
    {[156,207,250,279,315,349,399,443,695,735,795,833].map((x,i) =>
      <g key={x} transform={`translate(${x} 556) scale(${.55+(i*7%11)/16})`}>
        <path d="M-9-19Q-40-13-32-38Q-62-60-37-79Q-36-102-22-96Q-2-145 16-107Q45-108 32-79Q53-77 39-59Q50-31 21-34Q18-18-9-19" fill={["#9b9c53","#63845b","#c69643","#8c9553"][i%4]}/>
        <path d="M0 0Q8-44-11-87M1-26L21-62M-1-50L-26-71M3-12L-3 1" strokeWidth="2.5"/>
        <path d="M-31-59L-13-32M-29-66L-14-46M-21-68L-6-47M-5-71L8-50M-1-73L10-56M20-68L31-49"/>
      </g>)}
    <g transform="translate(0 12)">
      <path d="M438 572L476 546Q740 486 1020 335V626L477 607Z" fill="#cb9c72"/>
      <path d="M477 551Q767 495 1020 356L1010 401Q774 514 476 571Z" fill="#ffe5bc"/>
      {[[493,73,36],[578,120,67],[716,193,119],[930,295,196]].map(([x,w,h]) =>
        <g key={x} transform={`translate(${x} 610) scale(${w/100} ${h/100})`}>
          <path d="M0 30V0C12-96 80-146 100-26V30Z" fill="#7499a1"/>
          <path d="M0 0C12-96 80-146 100-26C74-107 30-69 16 0Z" fill="#644f45"/>
          <path d="M-4 0C10-114 86-161 105-29M-6-6C8-118 92-171 105-37" strokeWidth="2"/>
          {detail && series(15).map(j => <path key={j} d={`M${j*6} ${-13-j*(15-j)*1.48}l${(j-8)*.88} -9`}/>)}
          <path d="M-9-22H11L15 4H-13Z" fill="#f5d8ad"/>
        </g>)}
      <path d="M470 547Q765 480 1028 331M470 541Q767 472 1028 322M471 532Q752 463 1025 300" strokeWidth="2.6"/>
      <path d="M465 537Q756 470 1026 313" strokeWidth="14" strokeDasharray="1.5 6"/>
      {detail && series(12).map(i => <g key={i} transform={`translate(${500+42*i} ${527-11*i-.55*i*i}) scale(${.58+i*.045})`}>
        <path d="M-3 0V-34H3V0M-5-33L-9-50 0-57 9-50 5-33Z" fill="#524335"/>
        <path d="M-5-48H5L3-37H-3Z" fill="#f9c361"/>
      </g>)}
      <path d="M865 639L881 558 917 545 948 649Z" fill="#e5c099"/>
      <path d="M869 629L907 619 946 631M876 602L911 593 935 601M908 548V648M880 563L914 555 925 559"/>
      <path d="M870 632L884 568 908 557V643Z" fill={`url(#${id}-stone)`}/>
      <path d="M398 652H545M484 661L620 658M684 664L751 663M829 661L979 658M838 671L926 668"/>
    </g>
    {detail && series(88).map(i => <path key={i} d={`M${155+(i*151)%817} ${599+(i*91)%171}l${9+i*53%66} ${i%5-2}`} opacity={.2+(i%7)*.09} strokeWidth={.7+i%3*.55}/>)}
  </g>;
}

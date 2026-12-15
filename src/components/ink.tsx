import { useId, type ReactNode } from "react";

// A second, lighter pen pass sits slightly out of register with the wash.
export function Ink({ children, preview = false }: { children: ReactNode; preview?: boolean }) {
  const key = useId().replace(/[^a-z0-9]/gi, "");
  if (preview) return <g className="pen">{children}</g>;
  return <>
    <defs>
      <filter id={`${key}-nib`} x="-4%" y="-4%" width="108%" height="108%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".047 .063" numOctaves="3" seed="22" result="wobble"/>
        <feDisplacementMap in="SourceGraphic" in2="wobble" scale="4.5" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </defs>
    <g filter={`url(#${key}-nib)`}>
      <g className="pen" id={`${key}-ink`}>{children}</g>
      <use href={`#${key}-ink`} transform="translate(1.5 -1.25)" opacity=".28" strokeDasharray="16 2 4 1 28 4"/>
    </g>
  </>;
}

export function Hatch({ id }: { id: string }) {
  return <pattern id={id} patternUnits="userSpaceOnUse" width="35" height="40">
    <path d="M-3 4L8-8M-4 16L14-5M-3 23L19-3M-4 36L29-3M0 42L36 1M10 41L38 10M20 42L36 22M29 44L39 32" fill="none" stroke="#2f2726" strokeWidth="1.1"/>
    <path d="M0 9L24 34M6 8L19 21M20-4L40 19M-4 13L13 31" fill="none" stroke="#473028" strokeWidth=".7"/>
  </pattern>;
}

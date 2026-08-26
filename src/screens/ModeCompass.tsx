import { forwardRef } from 'react'

export const ModeCompass = forwardRef<SVGGElement, Readonly<{ className?: string }>>(function ModeCompass(
  { className },
  needleRef,
) {
  return <svg
    aria-hidden="true"
    className={className}
    data-testid="mode-compass"
    focusable="false"
    viewBox="0 0 240 240"
  >
    <circle cx="120" cy="120" fill="var(--cream)" r="104" stroke="var(--ink)" strokeWidth="5" />
    <circle cx="120" cy="120" fill="none" opacity="0.26" r="82" stroke="var(--green)" strokeWidth="2" />
    <path
      d="M120 17v15M120 208v15M17 120h15M208 120h15M49 49l10 10M181 181l10 10M191 49l-10 10M59 181l-10 10"
      fill="none"
      stroke="var(--ink)"
      strokeLinecap="round"
      strokeWidth="4"
    />
    <g fill="var(--green)" fontFamily="Inter, system-ui, sans-serif" fontSize="13" fontWeight="900" textAnchor="middle">
      <text x="120" y="51">N</text>
      <text x="190" y="125">L</text>
      <text x="120" y="198">S</text>
      <text x="49" y="125">O</text>
    </g>
    <g className="mode-compass-needle" data-testid="mode-compass-needle" ref={needleRef}>
      <path d="M120 47 137 121 120 136 103 121Z" fill="var(--sun)" stroke="var(--ink)" strokeLinejoin="round" strokeWidth="4" />
      <path d="m120 193-17-72 17 15 17-15Z" fill="var(--cream)" stroke="var(--ink)" strokeLinejoin="round" strokeWidth="4" />
      <circle cx="120" cy="120" fill="var(--ink)" r="9" />
      <circle cx="117" cy="117" fill="var(--cream)" r="2.5" />
    </g>
  </svg>
})

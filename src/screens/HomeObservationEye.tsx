import type { Ref } from 'react'

export function HomeObservationEye({ className, pupilClassName, pupilRef }: Readonly<{
  className?: string
  pupilClassName?: string
  pupilRef?: Ref<SVGGElement>
}>) {
  return <svg
    aria-hidden="true"
    className={className}
    data-testid="home-observation-eye"
    focusable="false"
    viewBox="0 0 180 112"
  >
    <path
      d="M9 56C29 25 57 11 90 11s61 14 81 45c-20 31-48 45-81 45S29 87 9 56Z"
      fill="var(--cream)"
      stroke="var(--ink)"
      strokeLinejoin="round"
      strokeWidth="6"
    />
    <path
      d="M26 55c18-20 39-30 64-30s46 10 64 30"
      fill="none"
      opacity="0.2"
      stroke="var(--green)"
      strokeLinecap="round"
      strokeWidth="3"
    />
    <circle cx="90" cy="56" fill="var(--sun)" r="26" stroke="var(--ink)" strokeWidth="5" />
    <g className={pupilClassName} ref={pupilRef}>
      <circle cx="90" cy="56" fill="var(--forest)" r="12" />
      <circle cx="86" cy="52" fill="var(--cream)" r="3.5" />
    </g>
    <path
      d="M51 21 44 10M72 13 69 3M108 13l3-10M129 21l7-11"
      fill="none"
      stroke="var(--ink)"
      strokeLinecap="round"
      strokeWidth="4"
    />
  </svg>
}

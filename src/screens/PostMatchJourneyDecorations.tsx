import type { JourneyOutcome } from './post-match-journey-data'

type IconProps = Readonly<{ className?: string }>

export function ArrowIcon({ className }: IconProps) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <path d="m5 19 14-14M9 5h10v10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}

export function OutcomeIcon({ outcome, className }: Readonly<IconProps & { outcome: JourneyOutcome }>) {
  if (outcome === 'correct') return <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <path d="m5 12.5 4.1 4.1L19 7" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
  if (outcome === 'wrong') return <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <path d="m7 7 10 10M17 7 7 17" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
  </svg>
  return <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <path d="M6 12h12" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
  </svg>
}

export function CompassIcon({ className }: IconProps) {
  return <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">
    <circle cx="24" cy="24" r="17.5" stroke="currentColor" strokeWidth="1.7" />
    <path d="m30.5 17.5-4.1 9.1-8.9 3.9 4.1-9.1 8.9-3.9Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    <path d="M24 4.5v4M24 39.5v4M4.5 24h4M39.5 24h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
}

export function LocationFlagIcon({ className }: IconProps) {
  return <svg className={className} viewBox="0 0 56 56" fill="none" aria-hidden="true" focusable="false">
    <path d="M25 48c0-9.7-11.5-14.8-11.5-24.2a14.5 14.5 0 1 1 29 0C42.5 33.2 31 38.3 31 48" fill="currentColor" opacity=".16" />
    <path d="M28 35c-5.9-5.8-9.5-10-9.5-15.3a9.5 9.5 0 1 1 19 0C37.5 25 33.9 29.2 28 35Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <circle cx="28" cy="19.5" r="3.1" stroke="currentColor" strokeWidth="1.6" />
    <path d="M39.5 31.5v16M39.5 32h11l-7 4 7 4h-11" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}

export function EyeIcon({ className }: IconProps) {
  return <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">
    <path d="M5.5 24s6.5-10 18.5-10 18.5 10 18.5 10-6.5 10-18.5 10S5.5 24 5.5 24Z" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="24" cy="24" r="4.8" stroke="currentColor" strokeWidth="1.8" />
  </svg>
}

export function BinocularsIcon({ className }: IconProps) {
  return <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">
    <path d="M12 16h7l2 5v10a5 5 0 0 1-10 0V21l1-5ZM36 16h-7l-2 5v10a5 5 0 0 0 10 0V21l-1-5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M19 22h10M16 16v-3h4l2 5M32 16v-3h-4l-2 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}

export function MapIcon({ className }: IconProps) {
  return <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">
    <path d="m6 10 12-4 12 4 12-4v32l-12 4-12-4-12 4V10Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    <path d="M18 6v32M30 10v32M12 22h5M34 27h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
}

export function MountainSunIcon({ className }: IconProps) {
  return <svg className={className} viewBox="0 0 68 48" fill="none" aria-hidden="true" focusable="false">
    <circle cx="51" cy="13" r="6" stroke="currentColor" strokeWidth="1.5" />
    <path d="M4 40 24 19l9 9 7-8 22 20H4Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    <path d="m15 40 12-12 8 8 5-6M48 4v-3M60 9l3-2M55 19l3 2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
}

export function TrophyIcon({ className }: IconProps) {
  return <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">
    <path d="M15 8h18v9c0 7-3.4 11-9 11s-9-4-9-11V8Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M15 12H8v3c0 5 3.2 8 8 8M33 12h7v3c0 5-3.2 8-8 8M24 28v8M17 40h14M19 36h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}

export function StarburstIcon({ className }: IconProps) {
  return <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">
    <path d="M24 4v12M24 32v12M4 24h12M32 24h12M9.9 9.9l8.5 8.5M29.6 29.6l8.5 8.5M38.1 9.9l-8.5 8.5M18.4 29.6l-8.5 8.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="24" cy="24" r="4" stroke="currentColor" strokeWidth="1.5" />
  </svg>
}

export function SunIcon({ className }: IconProps) {
  return <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true" focusable="false">
    <circle cx="16" cy="16" r="5.5" stroke="currentColor" strokeWidth="1.6" />
    <path d="M16 2v4M16 26v4M2 16h4M26 16h4M6.1 6.1l2.8 2.8M23.1 23.1l2.8 2.8M25.9 6.1l-2.8 2.8M8.9 23.1l-2.8 2.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
}

export function ClipIcon({ className }: IconProps) {
  return <svg className={className} viewBox="0 0 24 48" fill="none" aria-hidden="true" focusable="false">
    <path d="M15.5 8v27.5a6 6 0 0 1-12 0V11a5 5 0 0 1 10 0v22a4 4 0 0 1-8 0V14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
}

import type { CompetitionFormat } from './types'

/** Human-readable format label for setup, handoff, and summary screens. */
export function competitionFormatLabel(format: CompetitionFormat): string {
  switch (format) {
    case 'single':
      return 'Partida única'
    case 'best-of-3':
      return 'Melhor de 3'
    case 'best-of-5':
      return 'Melhor de 5'
    case 'best-of-7':
      return 'Melhor de 7'
  }
}

export const COMPETITION_FORMAT_OPTIONS: readonly {
  id: CompetitionFormat
  label: string
}[] = [
  { id: 'single', label: competitionFormatLabel('single') },
  { id: 'best-of-3', label: competitionFormatLabel('best-of-3') },
  { id: 'best-of-5', label: competitionFormatLabel('best-of-5') },
  { id: 'best-of-7', label: competitionFormatLabel('best-of-7') },
]

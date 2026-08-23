import type { GameResult } from '../game-core'
import { isVictoryResult } from './result-victory'

export type ResultTitle = Readonly<{
  id: string
  label: string
  perfect: boolean
}>

/**
 * Cosmetic performance title for the result screen.
 * Priority: timeout → perfect → near-perfect → victory threshold → any hit → zero.
 */
export function selectResultTitle(result: GameResult): ResultTitle {
  const total = result.cityOrder.length
  const hits = result.hits

  if (result.status === 'timeout') {
    return { id: 'timeout-trail', label: 'Tempo esgotado no caminho', perfect: false }
  }
  if (total > 0 && hits === total) {
    return { id: 'queijim-supremo', label: 'Queijim Supremo', perfect: true }
  }
  if (total > 0 && hits === total - 1) {
    return { id: 'lenda-sul-minas', label: 'Lenda do Sul de Minas', perfect: false }
  }
  if (total > 0 && isVictoryResult(result)) {
    return { id: 'conhecedor-pracas', label: 'Conhecedor das Praças', perfect: false }
  }
  if (hits >= 1) {
    return { id: 'mineiro-treinamento', label: 'Mineiro em Treinamento', perfect: false }
  }
  return { id: 'turista-perdido', label: 'Turista Perdido', perfect: false }
}

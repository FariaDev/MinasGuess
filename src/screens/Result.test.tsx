import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import type { GameResult } from '../game-core'
import { Result } from './Result'
import type { ResultState } from './types'

const content = contentManifestSchema.parse(manifestJson)

afterEach(cleanup)

describe('result celebration and defeat feedback', () => {
  it('shows confetti only for a completed result with at least half of the answers correct', () => {
    renderResult(fixtureResult('completed', 3))

    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-tone', 'victory')
    expect(screen.getByTestId('result-confetti')).toBeInTheDocument()
  })

  it('uses the defeat treatment without celebratory confetti below the victory threshold', () => {
    renderResult(fixtureResult('completed', 2))

    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-tone', 'defeat')
    expect(screen.queryByTestId('result-confetti')).not.toBeInTheDocument()
  })

  it('keeps timeout separate from victory and defeat completion effects', () => {
    renderResult(fixtureResult('timeout', 0))

    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-tone', 'timeout')
    expect(screen.queryByTestId('result-confetti')).not.toBeInTheDocument()
  })
})

function renderResult(result: GameResult) {
  const state: ResultState = {
    phase: result.status === 'timeout' ? 'result-timeout' : 'result-completed',
    result,
  }
  return render(<Result
    content={content}
    state={state}
    currentAttemptId={null}
    ranking={null}
    travelStamp={null}
    onReplay={vi.fn()}
    onCollection={vi.fn()}
    onHome={vi.fn()}
  />)
}

function fixtureResult(status: GameResult['status'], hits: number): GameResult {
  const cityOrder = content.cities.slice(0, 6).map((city) => city.id)
  return {
    mode: 'classic',
    status,
    cityOrder,
    score: hits * 100,
    hits,
    elapsedMs: 10_000,
    remainingMs: null,
    speedBonus: 0,
    history: cityOrder.map((_, index) => index < hits),
  }
}

import { useLayoutEffect, useRef, useState } from 'react'
import type { GameMode } from '../game-core'
import {
  MODE_SELECTION_CARDS,
  type ModeSelectionChoice,
} from './mode-copy'
import { ModeSelectionDial } from './mode-selection-dial/ModeSelectionDial'

export function ModeSelection({ onSelect, onBack }: Readonly<{
  onSelect: (choice: ModeSelectionChoice) => void
  onBack: () => void
}>) {
  const [selectedId, setSelectedId] = useState<ModeSelectionChoice>('classic')
  const selected = MODE_SELECTION_CARDS.find((mode) => mode.id === selectedId) ?? MODE_SELECTION_CARDS[0]!
  const tabRefs = useRef<Partial<Record<ModeSelectionChoice, HTMLButtonElement | null>>>({})
  const pendingFocusRef = useRef<ModeSelectionChoice | null>(null)

  const selectMode = (id: ModeSelectionChoice) => {
    pendingFocusRef.current = id
    setSelectedId(id)
  }

  useLayoutEffect(() => {
    const id = pendingFocusRef.current
    if (!id) return
    pendingFocusRef.current = null
    tabRefs.current[id]?.focus()
  }, [selectedId])

  return <ModeSelectionDial
    onBack={onBack}
    onInspect={selectMode}
    onSelect={onSelect}
    registerTab={(id, node) => { tabRefs.current[id] = node }}
    selected={selected}
    selectedId={selectedId}
  />
}

export type { ModeSelectionChoice, GameMode }

import { useState } from 'react'
import type { FetimonId, FetimonPlacement } from '../collectibles/catalog'
import { FetimonSpot } from './FetimonSpot'

export function FetimonOverlay({ placement, onDiscoverFetimon, onAfterKeyboardDiscover, interactionLocked = false }: Readonly<{
  placement: FetimonPlacement | null
  onDiscoverFetimon: (id: FetimonId) => void
  onAfterKeyboardDiscover?: () => void
  interactionLocked?: boolean
}>) {
  const [departingId, setDepartingId] = useState<FetimonId | null>(null)
  if (!placement) return null

  if (interactionLocked && departingId !== placement.fetimonId) return null

  return <FetimonSpot
    placement={placement}
    onDiscover={(id) => {
      setDepartingId(id)
      onDiscoverFetimon(id)
    }}
    onExitComplete={() => setDepartingId(null)}
    onAfterKeyboardDiscover={onAfterKeyboardDiscover}
  />
}

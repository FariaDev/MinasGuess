import { useState } from 'react'
import type { FetimonId, FetimonPlacement } from '../collectibles/catalog'
import type { DiscoverFetimon } from '../collectibles/fetimon-feedback'
import { FetimonSpot } from './FetimonSpot'

export function FetimonOverlay({ placement, onDiscoverFetimon, onAfterKeyboardDiscover, interactionLocked = false }: Readonly<{
  placement: FetimonPlacement | null
  onDiscoverFetimon: DiscoverFetimon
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
      return onDiscoverFetimon(id)
    }}
    onExitComplete={() => setDepartingId(null)}
    onAfterKeyboardDiscover={onAfterKeyboardDiscover}
  />
}

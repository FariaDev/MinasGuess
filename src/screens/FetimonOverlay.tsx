import { useState } from 'react'
import type { FetimonId, FetimonPlacement } from '../collectibles/catalog'
import { FetimonSpot } from './FetimonSpot'

export function FetimonOverlay({ placement, foundFetimonIds, onDiscoverFetimon, onAfterKeyboardDiscover }: Readonly<{
  placement: FetimonPlacement | null
  foundFetimonIds: readonly FetimonId[]
  onDiscoverFetimon: (id: FetimonId) => void
  onAfterKeyboardDiscover?: () => void
}>) {
  const [departingId, setDepartingId] = useState<FetimonId | null>(null)
  if (!placement) return null

  const found = foundFetimonIds.includes(placement.fetimonId)
  if (found && departingId !== placement.fetimonId) return null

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

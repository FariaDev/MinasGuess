import { useSyncExternalStore } from 'react'

export type NetworkTier = 'normal' | 'constrained'

export type NetworkPolicy = Readonly<{
  tier: NetworkTier
  imageWidthCap: number | null
  allowIntentPreload: boolean
  speculativeDelayMs: number
}>

type NetworkInformationLike = Readonly<{
  saveData?: boolean
  effectiveType?: string
  addEventListener?: (type: 'change', listener: () => void) => void
  removeEventListener?: (type: 'change', listener: () => void) => void
}>

type NavigatorWithConnection = Navigator & Readonly<{
  connection?: NetworkInformationLike
  mozConnection?: NetworkInformationLike
  webkitConnection?: NetworkInformationLike
}>

const NORMAL_POLICY: NetworkPolicy = Object.freeze({
  tier: 'normal',
  imageWidthCap: null,
  allowIntentPreload: true,
  speculativeDelayMs: 350,
})

const CONSTRAINED_POLICY: NetworkPolicy = Object.freeze({
  tier: 'constrained',
  imageWidthCap: 480,
  allowIntentPreload: false,
  speculativeDelayMs: 1_000,
})

const AVIF_PROBE = 'data:image/avif;base64,AAAAHGZ0eXBhdmlmAAAAAG1pZjFhdmlmbWlhZgAAANZtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAACJpbG9jAAAAAERAAAEAAQAAAAAA+gABAAAAAAAAAB0AAAAjaWluZgAAAAAAAQAAABVpbmZlAgAAAAABAABhdjAxAAAAAA5waXRtAAAAAAABAAAAVmlwcnAAAAA4aXBjbwAAAAxhdjFDgSACAAAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAABZpcG1hAAAAAAAAAAEAAQOBAgMAAAAlbWRhdBIACgc4AAaQENBpMhAZQmMEwAA0AACQQMkcYIpq'
let avifSupport: Promise<boolean> | null = null

export function resolveNetworkPolicy(connection?: NetworkInformationLike | null): NetworkPolicy {
  if (connection?.saveData) return CONSTRAINED_POLICY
  return connection?.effectiveType === 'slow-2g'
    || connection?.effectiveType === '2g'
    || connection?.effectiveType === '3g'
    ? CONSTRAINED_POLICY
    : NORMAL_POLICY
}

export function currentNetworkPolicy(): NetworkPolicy {
  return resolveNetworkPolicy(readConnection())
}

export function useNetworkPolicy(): NetworkPolicy {
  return useSyncExternalStore(subscribe, currentNetworkPolicy, () => NORMAL_POLICY)
}

export function supportsAvif(): Promise<boolean> {
  if (avifSupport) return avifSupport
  avifSupport = typeof Image === 'function' ? probeAvif(() => new Image()) : Promise.resolve(false)
  return avifSupport
}

export function probeAvif(createImage: () => Pick<HTMLImageElement, 'width' | 'height' | 'src' | 'onload' | 'onerror'>): Promise<boolean> {
  return new Promise((resolve) => {
    const image = createImage()
    image.onload = () => resolve(image.width === 1 && image.height === 1)
    image.onerror = () => resolve(false)
    image.src = AVIF_PROBE
  })
}

function readConnection(): NetworkInformationLike | undefined {
  if (typeof navigator === 'undefined') return undefined
  const candidate = navigator as NavigatorWithConnection
  return candidate.connection ?? candidate.mozConnection ?? candidate.webkitConnection
}

function subscribe(listener: () => void): () => void {
  const connection = readConnection()
  connection?.addEventListener?.('change', listener)
  return () => connection?.removeEventListener?.('change', listener)
}

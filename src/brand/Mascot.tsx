import type { MascotPose } from './mascote'
import { MASCOT_POSES } from './mascote'
import { useNetworkPolicy } from '../app/network-policy'

export function Mascot({
  pose,
  className,
  loading = 'lazy',
}: Readonly<{
  pose: MascotPose
  className?: string
  loading?: 'eager' | 'lazy'
}>) {
  const asset = MASCOT_POSES[pose]
  const policy = useNetworkPolicy()
  const webpSources = policy.tier === 'constrained'
    ? `${asset.webpSmall} 256w`
    : `${asset.webpSmall} 256w, ${asset.webp} ${asset.width}w`
  const pngSources = policy.tier === 'constrained'
    ? `${asset.pngSmall} 256w`
    : `${asset.pngSmall} 256w, ${asset.png} ${asset.width}w`
  return <picture className={className} aria-hidden="true">
    <source srcSet={webpSources} sizes="(max-width: 48rem) 55vw, 18rem" type="image/webp" />
    <img
      alt=""
      decoding="async"
      draggable={false}
      height={asset.height}
      loading={loading}
      src={asset.png}
      srcSet={pngSources}
      sizes="(max-width: 48rem) 55vw, 18rem"
      width={asset.width}
    />
  </picture>
}

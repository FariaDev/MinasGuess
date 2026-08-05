import type { MascotPose } from './mascote'
import { MASCOT_POSES } from './mascote'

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
  return <picture className={className} aria-hidden="true">
    <source srcSet={asset.webp} type="image/webp" />
    <img
      alt=""
      decoding="async"
      draggable={false}
      height={asset.height}
      loading={loading}
      src={asset.png}
      width={asset.width}
    />
  </picture>
}

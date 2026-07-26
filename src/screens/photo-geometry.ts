export type PhotoPlane = Readonly<{
  left: number
  top: number
  width: number
  height: number
}>

export function calculateCoverPlane({
  containerWidth,
  containerHeight,
  sourceWidth,
  sourceHeight,
  objectPosition = '50% 50%',
}: Readonly<{
  containerWidth: number
  containerHeight: number
  sourceWidth: number
  sourceHeight: number
  objectPosition?: string
}>): PhotoPlane {
  if (containerWidth <= 0 || containerHeight <= 0 || sourceWidth <= 0 || sourceHeight <= 0) {
    return { left: 0, top: 0, width: containerWidth, height: containerHeight }
  }

  const scale = Math.max(containerWidth / sourceWidth, containerHeight / sourceHeight)
  const width = sourceWidth * scale
  const height = sourceHeight * scale
  const [horizontal, vertical] = percentagePosition(objectPosition)

  return {
    left: (containerWidth - width) * horizontal,
    top: (containerHeight - height) * vertical,
    width,
    height,
  }
}

function percentagePosition(value: string): readonly [number, number] {
  const percentages = value.match(/-?\d+(?:\.\d+)?%/g)
  if (!percentages?.length) return [0.5, 0.5]
  const horizontal = Number.parseFloat(percentages[0]!) / 100
  const vertical = Number.parseFloat(percentages[1] ?? percentages[0]!) / 100
  return [horizontal, vertical]
}

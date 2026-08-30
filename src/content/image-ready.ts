/** Resolve after the browser has a drawable frame, even when decode() is unavailable. */
export async function waitForImageDecode(image: Pick<HTMLImageElement, 'decode'>): Promise<void> {
  if (typeof image.decode !== 'function') return
  try {
    await image.decode()
  } catch {
    // A load event still represents the browser's usable fallback path. The
    // caller may render its normal error state if the resource itself fails.
  }
}

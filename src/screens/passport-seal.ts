const STOP_WORDS = new Set(['a', 'as', 'da', 'das', 'de', 'do', 'dos', 'e', 'o', 'os'])

/**
 * Two-letter seal mark from the city name (skip common Portuguese particles).
 * Single-word cities use the first two letters.
 * All discovered seals share the same color, rotation, and border — only the
 * letters differ, so no city looks “special” by accident.
 */
export function citySealInitials(cityName: string): string {
  const words = cityName
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .split(/[\s/-]+/)
    .map((word) => word.replace(/[^\p{L}]/gu, ''))
    .filter((word) => word.length > 0 && !STOP_WORDS.has(word.toLowerCase()))

  if (words.length === 0) return 'MG'
  if (words.length === 1) {
    const word = words[0]!
    return word.slice(0, Math.min(2, word.length)).toUpperCase()
  }
  return `${words[0]![0]!}${words[1]![0]!}`.toUpperCase()
}

/** Label for a discovered passport seal; locked seals stay generic MG. */
export function passportSealLabel(_cityId: string, cityName: string): string {
  return citySealInitials(cityName)
}

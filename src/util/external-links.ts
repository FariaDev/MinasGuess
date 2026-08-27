/** Public contact address for MinasGuess (mailto links in Home / Credits). */
export const CONTACT_EMAIL = 'fariadev147@hotmail.com'
export const PLANNING_LINK_LABEL = 'Planejar no portal oficial de Minas Gerais'
export const PLANNING_ACCESS_WARNING = 'Consulte acesso, horários e condições antes de sair.'

const DEFAULT_CONTACT_SUBJECT = 'MinasGuess — contato'

/**
 * Builds a mailto: URL for player contact.
 * Optional subject is URL-encoded for clients that support it.
 */
export function contactMailto(subject: string = DEFAULT_CONTACT_SUBJECT): string {
  const trimmed = subject.trim()
  if (!trimmed) return `mailto:${CONTACT_EMAIL}`
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(trimmed)}`
}

/**
 * External “learn more” URL for a revealed city.
 * Uses Portuguese Wikipedia search with Minas Gerais context — no per-city content
 * maintenance, no spoiler before the answer (caller must gate on answered).
 */
export function cityLearnMoreUrl(cityName: string): string {
  const query = `${cityName.trim()} Minas Gerais`.replace(/\s+/g, ' ').trim()
  const params = new URLSearchParams({
    search: query,
    go: 'Go',
  })
  return `https://pt.wikipedia.org/wiki/Special:Search?${params.toString()}`
}

/**
 * Official Minas Gerais tourism portal destination page.
 * Content ids already use the same stable, accent-free slugs as the portal.
 */
export function cityPlanningUrl(cityId: string): string {
  const slug = cityId.trim().toLowerCase()
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return 'https://www.minasgerais.com.br/pt/destinos'
  }
  return `https://www.minasgerais.com.br/pt/destinos/${slug}`
}

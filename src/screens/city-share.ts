import { deliverResultShare, type ResultShareCapabilities, type ResultShareOutcome, type ResultSharePayload } from './result-share'

export type CityShareInput = Readonly<{
  name: string
  curiosity: string
}>

export function buildCitySharePayload(
  city: CityShareInput,
  homeUrl: string,
): ResultSharePayload {
  const text = [
    'MinasGuess — Carimbo conquistado',
    city.name,
    city.curiosity,
    'Você reconhece Minas só de olhar?',
  ].join('\n')
  const url = publicHomeUrl(homeUrl)

  return {
    native: {
      title: `MinasGuess — ${city.name}`,
      text,
      url,
    },
    clipboardText: `${text}\n\n${url}`,
  }
}

export function deliverCityShare(
  payload: ResultSharePayload,
  capabilities: ResultShareCapabilities,
  file?: File | null,
): Promise<ResultShareOutcome> {
  return deliverResultShare(payload, capabilities, file)
}

function publicHomeUrl(homeUrl: string): string {
  const url = new URL(homeUrl)
  url.search = ''
  url.hash = ''
  return url.toString()
}

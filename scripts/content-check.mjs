import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const webRoot = fileURLToPath(new URL('..', import.meta.url))
const sourceRoot = resolve(webRoot, 'source')
const rounds = JSON.parse(await readFile(resolve(sourceRoot, 'files/classic_rounds.json'), 'utf8')).classicModeRounds
const sources = JSON.parse(await readFile(resolve(sourceRoot, 'assets/city_images/sources.json'), 'utf8'))

if (!Array.isArray(rounds)) {
  throw new Error('Web source parity failed: classicModeRounds must be an array')
}

const activeImageCount = rounds.reduce((total, round) => total + (Array.isArray(round.imagens) ? round.imagens.length : 0), 0)
const sourceIds = new Set(sources.map((source) => source.cityId))
const curiosityCount = rounds.filter((round) => typeof round.curiosidade === 'string' && round.curiosidade.trim().length > 0).length

if (rounds.length !== 18 || activeImageCount !== 36 || sourceIds.size !== 18 || curiosityCount !== 18) {
  throw new Error(`Web source parity failed: cities=${rounds.length}, activeImages=${activeImageCount}, sourceCities=${sourceIds.size}, curiosity=${curiosityCount}`)
}

console.log('CONTENT_SOURCE_PARITY_OK cities=18 activeImages=36 sourceCities=18 curiosity=18')

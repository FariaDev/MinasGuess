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
const editorialContract = rounds.every((round) => {
  const options = Array.isArray(round.opcoes) ? round.opcoes : []
  const hints = Array.isArray(round.dicas) ? round.dicas : []
  const images = Array.isArray(round.imagens) ? round.imagens : []
  return images.length >= 2
    && images.length <= 4
    && options.length === 4
    && new Set(options).size === 4
    && Number.isInteger(round.indiceCorreto)
    && options[round.indiceCorreto - 1] === round.cidadeCorreta
    && hints.length === 2
})

if (rounds.length !== 50 || sources.length !== activeImageCount || sourceIds.size !== 50 || curiosityCount !== 50 || !editorialContract) {
  throw new Error(`Web source parity failed: cities=${rounds.length}, activeImages=${activeImageCount}, sourceCities=${sourceIds.size}, curiosity=${curiosityCount}, editorial=${editorialContract}`)
}

console.log(`CONTENT_SOURCE_PARITY_OK cities=50 activeImages=${activeImageCount} sourceCities=50 curiosity=50`)

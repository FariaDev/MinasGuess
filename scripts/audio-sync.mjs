import { mkdir, readdir, unlink } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const source = resolve(root, 'source', 'files')
const target = resolve(root, 'public', 'audio')
const assets = [
  { input: 'mg_audio_botao_click.wav', output: 'mg_audio_botao_click.mp3', bitrate: '96k' },
  {
    input: 'mg_audio_selecionar_resposta.wav',
    output: 'mg_audio_selecionar_resposta.mp3',
    bitrate: '96k',
    filter: 'asetrate=57600,aresample=48000,volume=0.8',
  },
  {
    input: 'mg_audio_transicao_tela.wav',
    output: 'mg_audio_transicao_tela.mp3',
    bitrate: '96k',
    filter: 'aecho=0.8:0.5:60:0.35,lowpass=f=5200,volume=0.8',
  },
  { input: 'mg_audio_vitoria_curta.wav', output: 'mg_audio_vitoria_curta.mp3', bitrate: '96k' },
  {
    input: 'assets/audio-sources/voice-crowd-small-applause-cheer-nox-sound.mp3',
    output: 'mg_audio_vitoria_final.mp3',
    bitrate: '96k',
    source: 'web',
  },
  { input: 'mg_audio_derrota_curta.wav', output: 'mg_audio_derrota_curta.mp3', bitrate: '96k' },
  { input: 'mg_audio_derrota_suspense.wav', output: 'mg_audio_derrota_suspense.mp3', bitrate: '96k' },
  {
    input: 'assets/audio-sources/wah-wah-sad-trombone-kirbydx.mp3',
    output: 'mg_audio_derrota_final.mp3',
    bitrate: '96k',
    source: 'web',
    // Full ~5.2s phrase: keep the wah-wah intact, then a long “end of song” fade.
    filter: 'afade=t=out:st=1.7:d=3.5:curve=exp',
  },
]
const check = process.argv.includes('--check')

await mkdir(target, { recursive: true })
const expected = new Set(assets.map(({ output }) => output))
const existing = await readdir(target)
if (!check) await Promise.all(existing.filter((name) => !expected.has(name)).map((name) => unlink(resolve(target, name))))

for (const asset of assets) {
  const input = asset.source === 'web' ? resolve(root, asset.input) : resolve(source, asset.input)
  const output = resolve(target, asset.output)
  if (!check) {
    const filter = asset.filter ? ['-af', asset.filter] : []
    await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', input, '-vn', '-map_metadata', '-1', ...filter, '-codec:a', 'libmp3lame', '-b:a', asset.bitrate, output])
  }
  const outputDuration = await duration(output)
  const expectedDuration = asset.expectedDuration ?? await duration(input)
  if (Math.abs(expectedDuration - outputDuration) > 0.2) {
    throw new Error(`audio duration mismatch: ${asset.output} expected≈${expectedDuration}s got ${outputDuration}s`)
  }
}

const outputNames = await readdir(target)
if (outputNames.length !== assets.length || outputNames.some((name) => !expected.has(name))) throw new Error('unexpected web audio asset')
console.log(`AUDIO_${check ? 'CHECK' : 'SYNC'}_OK files=${assets.length}`)

async function duration(path) {
  const value = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', path])
  const parsed = Number.parseFloat(value)
  if (!Number.isFinite(parsed) || parsed <= 0) throw new Error(`invalid audio asset: ${path}`)
  return parsed
}

function run(command, args) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk) => { stdout += chunk })
    child.stderr.on('data', (chunk) => { stderr += chunk })
    child.on('error', reject)
    child.on('close', (code) => code === 0 ? resolvePromise(stdout.trim()) : reject(new Error(`${command} failed (${code}): ${stderr.trim()}`)))
  })
}

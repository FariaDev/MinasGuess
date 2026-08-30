import { useState } from 'react'
import { BrandButton } from '../brand/Brand'
import {
  COMPETITION_AVATARS,
  COMPETITION_FORMAT_OPTIONS,
  competitionAvatarById,
  defaultAvatarForPlayer,
  type CompetitionAvatarId,
  type CompetitionFormat,
  type CompetitionSetup as CompetitionSetupValue,
} from '../competition'
import type { GameMode, MatchRules } from '../game-core'
import { THEMATIC_ROUTES, thematicRouteById, type ThematicRouteId } from '../game-core'
import { buildMatchRules, rulesForMode } from '../game-core/rules'
import styles from './CompetitionSetup.module.css'
import { OfflinePreparation, type OfflinePreparationRequest } from './OfflinePreparation'

export type CustomPlayMode = 'solo' | 'duel'

export type CustomSoloSetup = Readonly<{
  playMode: 'solo'
  rulesMode: GameMode
  rules: MatchRules
  thematicRouteId?: ThematicRouteId
  cityPool?: readonly string[]
}>

export type CustomDuelSetup = Readonly<{
  playMode: 'duel'
  competition: CompetitionSetupValue
}>

export type CustomSetupValue = CustomSoloSetup | CustomDuelSetup

const ROUND_OPTIONS = [3, 6, 9] as const
const TIME_OPTIONS_S = [15, 20, 30, 45] as const
const HINT_OPTIONS = [0, 1, 2] as const
const PHOTO_OPTIONS = [1, 2] as const


function knobsFromPreset(mode: GameMode): {
  cityCount: (typeof ROUND_OPTIONS)[number]
  roundSeconds: (typeof TIME_OPTIONS_S)[number]
  maxHints: (typeof HINT_OPTIONS)[number]
  maxImages: (typeof PHOTO_OPTIONS)[number]
  totalClock: boolean
} {
  const preset = rulesForMode(mode)
  return {
    cityCount: 6,
    roundSeconds: (preset.roundDurationMs / 1_000) as (typeof TIME_OPTIONS_S)[number],
    maxHints: preset.maxHints as (typeof HINT_OPTIONS)[number],
    maxImages: preset.maxImages as (typeof PHOTO_OPTIONS)[number],
    totalClock: preset.totalDurationMs !== null,
  }
}

export function CustomSetup({ initialThematicRouteId, onBack, onConfirm, onPrepareOffline, onInvalidateOffline }: Readonly<{
  initialThematicRouteId?: ThematicRouteId
  onBack: () => void
  onConfirm: (setup: CustomSetupValue) => void
  onPrepareOffline?: (setup: CustomSetupValue) => Promise<OfflinePreparationRequest>
  onInvalidateOffline?: () => void
}>) {
  const [playMode, setPlayMode] = useState<CustomPlayMode>('solo')
  const [rulesMode, setRulesMode] = useState<GameMode>('classic')
  const [knobs, setKnobs] = useState(() => knobsFromPreset('classic'))
  const [thematicRouteId, setThematicRouteId] = useState<ThematicRouteId | null>(initialThematicRouteId ?? null)
  const [format, setFormat] = useState<CompetitionFormat>('single')
  const [p1Avatar, setP1Avatar] = useState<CompetitionAvatarId>(defaultAvatarForPlayer('p1'))
  const [p2Avatar, setP2Avatar] = useState<CompetitionAvatarId>(defaultAvatarForPlayer('p2'))

  const canStart = playMode === 'solo' || p1Avatar !== p2Avatar
  const p1Name = competitionAvatarById(p1Avatar).name
  const p2Name = competitionAvatarById(p2Avatar).name
  const formatLabel = COMPETITION_FORMAT_OPTIONS.find((option) => option.id === format)?.label ?? 'Partida única'
  const styleLabel = rulesMode === 'challenge' ? 'Desafio' : 'Clássico'
  const hintsLabel = knobs.maxHints === 0 ? 'sem dicas' : `${knobs.maxHints} dica${knobs.maxHints > 1 ? 's' : ''}`
  const photosLabel = knobs.maxImages === 1 ? '1 foto' : '2 fotos'
  const routeLabel = thematicRouteId === null ? 'catálogo completo' : thematicRouteById(thematicRouteId)?.label ?? 'rota temática'
  const clockLabel = knobs.totalClock
    ? `relógio ${knobs.cityCount * knobs.roundSeconds}s`
    : 'sem relógio total'
  const summary = playMode === 'solo'
    ? `${styleLabel} · ${routeLabel} · ${knobs.cityCount} paradas · ${knobs.roundSeconds}s · ${hintsLabel} · ${photosLabel} · ${clockLabel}`
    : `1 vs 1 · ${formatLabel} · ${styleLabel} · ${routeLabel} · ${knobs.cityCount} paradas · ${knobs.roundSeconds}s · ${p1Name} × ${p2Name}`

  const applyPreset = (mode: GameMode) => {
    setRulesMode(mode)
    setKnobs(knobsFromPreset(mode))
  }

  const configuredSetup = (): CustomSetupValue | null => {
    if (!canStart) return null
    const rules = buildMatchRules({
      roundDurationMs: knobs.roundSeconds * 1_000,
      cityCount: knobs.cityCount,
      maxHints: knobs.maxHints,
      maxImages: knobs.maxImages,
      totalClock: knobs.totalClock,
    })

    const thematicRoute = thematicRouteById(thematicRouteId ?? undefined)

    if (playMode === 'solo') {
      return {
        playMode: 'solo',
        rulesMode,
        rules,
        ...(thematicRoute === undefined ? {} : {
          thematicRouteId: thematicRoute.id,
          cityPool: thematicRoute.cityIds,
        }),
      }
    }

    return {
      playMode: 'duel',
      competition: {
        format,
        rulesMode,
        rules,
        ...(thematicRoute === undefined ? {} : {
          thematicRouteId: thematicRoute.id,
          cityPool: thematicRoute.cityIds,
        }),
        players: [
          { id: 'p1', displayName: p1Name, avatarId: p1Avatar },
          { id: 'p2', displayName: p2Name, avatarId: p2Avatar },
        ],
      },
    }
  }

  const start = () => {
    const setup = configuredSetup()
    if (setup) onConfirm(setup)
  }

  return <main className={styles.screen} aria-labelledby="custom-setup-title">
    <header className={styles.header}>
      <BrandButton className={styles.brand} label="Voltar" onClick={onBack} />
      <button className={styles.back} onClick={onBack} type="button">← Voltar</button>
    </header>

    <section className={styles.intro}>
      <span>Modo personalizado</span>
      <h1 id="custom-setup-title">Montar rota</h1>
      <p>Escolha solo ou disputa, um estilo base e ajuste paradas, tempo, dicas e fotos.</p>
    </section>

    <div className={styles.body}>
      <section className={styles.block} aria-labelledby="who-label">
        <h2 id="who-label">Quem joga</h2>
        <div className={styles.segment} role="group" aria-label="Quem joga">
          <button type="button" className={styles.segmentBtn} data-active={playMode === 'solo' || undefined} onClick={() => setPlayMode('solo')}>Solo</button>
          <button type="button" className={styles.segmentBtn} data-active={playMode === 'duel' || undefined} onClick={() => setPlayMode('duel')}>1 vs 1</button>
        </div>
      </section>

      <section className={styles.block} aria-labelledby="preset-label">
        <h2 id="preset-label">Estilo base</h2>
        <div className={styles.segment} role="group" aria-label="Estilo base">
          <button type="button" className={styles.segmentBtn} data-active={rulesMode === 'classic' || undefined} onClick={() => applyPreset('classic')}>Clássico</button>
          <button type="button" className={styles.segmentBtn} data-active={rulesMode === 'challenge' || undefined} onClick={() => applyPreset('challenge')}>Desafio</button>
        </div>
      </section>

      <section className={styles.block} aria-labelledby="route-label">
        <h2 id="route-label">Rota temática</h2>
        <div className={styles.routeGrid} role="group" aria-label="Rota temática">
          <button
            type="button"
            className={styles.routeOption}
            data-active={thematicRouteId === null || undefined}
            onClick={() => setThematicRouteId(null)}
          >
            <strong>Catálogo completo</strong>
            <small>Todas as cidades disponíveis</small>
          </button>
          {THEMATIC_ROUTES.map((route) => (
            <button
              key={route.id}
              type="button"
              className={styles.routeOption}
              data-active={thematicRouteId === route.id || undefined}
              onClick={() => setThematicRouteId(route.id)}
            >
              <strong>{route.label}</strong>
              <small>{route.description}</small>
            </button>
          ))}
        </div>
      </section>

      <section className={styles.block} aria-labelledby="rounds-label">
        <h2 id="rounds-label">Paradas</h2>
        <div className={styles.segment3} role="group" aria-label="Quantidade de paradas">
          {ROUND_OPTIONS.map((value) => (
            <button
              key={value}
              type="button"
              className={styles.segmentBtn}
              data-active={knobs.cityCount === value || undefined}
              onClick={() => setKnobs((current) => ({ ...current, cityCount: value }))}
            >
              {value}
            </button>
          ))}
        </div>
      </section>

      <section className={styles.block} aria-labelledby="time-label">
        <h2 id="time-label">Tempo por parada</h2>
        <div className={styles.segment4} role="group" aria-label="Tempo por parada">
          {TIME_OPTIONS_S.map((value) => (
            <button
              key={value}
              type="button"
              className={styles.segmentBtn}
              data-active={knobs.roundSeconds === value || undefined}
              onClick={() => setKnobs((current) => ({ ...current, roundSeconds: value }))}
            >
              {value}s
            </button>
          ))}
        </div>
      </section>

      <section className={styles.block} aria-labelledby="hints-label">
        <h2 id="hints-label">Dicas por parada</h2>
        <div className={styles.segment3} role="group" aria-label="Dicas por parada">
          {HINT_OPTIONS.map((value) => (
            <button
              key={value}
              type="button"
              className={styles.segmentBtn}
              data-active={knobs.maxHints === value || undefined}
              onClick={() => setKnobs((current) => ({ ...current, maxHints: value }))}
            >
              {value === 0 ? 'Nenhuma' : value}
            </button>
          ))}
        </div>
      </section>

      <section className={styles.block} aria-labelledby="photos-label">
        <h2 id="photos-label">Fotos por parada</h2>
        <div className={styles.segment} role="group" aria-label="Fotos por parada">
          {PHOTO_OPTIONS.map((value) => (
            <button
              key={value}
              type="button"
              className={styles.segmentBtn}
              data-active={knobs.maxImages === value || undefined}
              onClick={() => setKnobs((current) => ({ ...current, maxImages: value }))}
            >
              {value === 1 ? '1 foto' : '2 fotos'}
            </button>
          ))}
        </div>
      </section>

      <section className={styles.block} aria-labelledby="total-label">
        <h2 id="total-label">Relógio total</h2>
        <div className={styles.segment} role="group" aria-label="Relógio total da rota">
          <button type="button" className={styles.segmentBtn} data-active={!knobs.totalClock || undefined} onClick={() => setKnobs((current) => ({ ...current, totalClock: false }))}>Desligado</button>
          <button type="button" className={styles.segmentBtn} data-active={knobs.totalClock || undefined} onClick={() => setKnobs((current) => ({ ...current, totalClock: true }))}>Ligado</button>
        </div>
        <p className={styles.hint} role="status">
          {knobs.totalClock
            ? `Um cronômetro da rota inteira: ${knobs.cityCount * knobs.roundSeconds}s (${knobs.cityCount} × ${knobs.roundSeconds}s). Se zerar, a rota acaba.`
            : 'Só o tempo de cada parada conta. A rota não encerra por um relógio global.'}
        </p>
      </section>

      {playMode === 'duel' ? <>
        <section className={styles.block} aria-labelledby="format-label">
          <h2 id="format-label">Formato da disputa</h2>
          <div className={styles.segment4} role="group" aria-label="Formato da disputa">
            {COMPETITION_FORMAT_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                className={styles.segmentBtn}
                data-active={format === option.id || undefined}
                onClick={() => setFormat(option.id)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </section>

        <div className={styles.players}>
          <PlayerEditor title="Jogador 1" avatarId={p1Avatar} otherAvatar={p2Avatar} displayName={p1Name} onChange={setP1Avatar} />
          <PlayerEditor title="Jogador 2" avatarId={p2Avatar} otherAvatar={p1Avatar} displayName={p2Name} onChange={setP2Avatar} />
        </div>
      </> : null}
    </div>

    <footer className={styles.footer}>
      <p className={styles.summary} aria-live="polite">
        <strong>Pronto para jogar:</strong> {summary}
      </p>
      {!canStart ? <p className={styles.footerHint} role="status">Escolham personagens diferentes.</p> : null}
      <button className={styles.cta} disabled={!canStart} onClick={start} type="button">
        {playMode === 'solo' ? 'Começar rota' : 'Começar disputa'}
        <b aria-hidden="true">→</b>
      </button>
      {onPrepareOffline ? <OfflinePreparation
        disabled={!canStart}
        requestKey={[
          playMode,
          rulesMode,
          knobs.cityCount,
          knobs.roundSeconds,
          knobs.maxHints,
          knobs.maxImages,
          knobs.totalClock,
          thematicRouteId ?? 'catalog',
          format,
        ].join(':')}
        onConfigurationChange={onInvalidateOffline}
        createRequest={async () => {
          const setup = configuredSetup()
          if (!setup) throw new Error('Escolha personagens diferentes antes de preparar a partida.')
          return await onPrepareOffline(setup)
        }}
      /> : null}
    </footer>
  </main>
}

function PlayerEditor({
  title,
  avatarId,
  otherAvatar,
  displayName,
  onChange,
}: Readonly<{
  title: string
  avatarId: CompetitionAvatarId
  otherAvatar: CompetitionAvatarId
  displayName: string
  onChange: (next: CompetitionAvatarId) => void
}>) {
  return <section className={styles.playerCard} aria-label={title}>
    <div className={styles.playerHead}>
      <h2>{title}</h2>
      <span className={styles.previewName}>{displayName}</span>
    </div>
    <div className={styles.avatars} role="radiogroup" aria-label={`Personagem de ${title}`}>
      {COMPETITION_AVATARS.map((avatar) => {
        const taken = avatar.id === otherAvatar
        const selected = avatarId === avatar.id
        return <button
          key={avatar.id}
          type="button"
          role="radio"
          aria-checked={selected}
          aria-label={taken ? `${avatar.name} (já escolhido)` : avatar.name}
          className={styles.avatarChip}
          data-selected={selected || undefined}
          data-taken={taken || undefined}
          disabled={taken}
          onClick={() => onChange(avatar.id)}
        >
          <img src={avatar.assetSrc} alt="" width={48} height={48} />
          <span>{avatar.name}</span>
        </button>
      })}
    </div>
  </section>
}

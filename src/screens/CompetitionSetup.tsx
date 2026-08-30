import { useState } from 'react'
import { BrandButton } from '../brand/Brand'
import {
  COMPETITION_AVATARS,
  COMPETITION_FORMAT_OPTIONS,
  competitionAvatarById,
  competitionFormatLabel,
  defaultAvatarForPlayer,
  type CompetitionAvatarId,
  type CompetitionFormat,
  type CompetitionSetup as CompetitionSetupValue,
} from '../competition'
import type { GameMode } from '../game-core'
import { rulesForMode } from '../game-core/rules'
import styles from './CompetitionSetup.module.css'
import { OfflinePreparation, type OfflinePreparationRequest } from './OfflinePreparation'

export function CompetitionSetup({ onBack, onConfirm, onPrepareOffline, onInvalidateOffline }: Readonly<{
  onBack: () => void
  onConfirm: (setup: CompetitionSetupValue) => void
  onPrepareOffline?: (setup: CompetitionSetupValue) => Promise<OfflinePreparationRequest>
  onInvalidateOffline?: () => void
}>) {
  const [format, setFormat] = useState<CompetitionFormat>('single')
  const [rulesMode, setRulesMode] = useState<GameMode>('classic')
  const [p1Avatar, setP1Avatar] = useState<CompetitionAvatarId>(defaultAvatarForPlayer('p1'))
  const [p2Avatar, setP2Avatar] = useState<CompetitionAvatarId>(defaultAvatarForPlayer('p2'))

  const canStart = p1Avatar !== p2Avatar
  const p1Name = competitionAvatarById(p1Avatar).name
  const p2Name = competitionAvatarById(p2Avatar).name
  const formatLabel = competitionFormatLabel(format)
  const rulesLabel = rulesMode === 'challenge' ? 'Desafio' : 'Clássico'
  const summary = `${formatLabel} · ${rulesLabel} · ${p1Name} × ${p2Name}`

  const configuredSetup = (): CompetitionSetupValue | null => canStart ? ({
      format,
      rulesMode,
      rules: rulesForMode(rulesMode),
      players: [
        { id: 'p1', displayName: p1Name, avatarId: p1Avatar },
        { id: 'p2', displayName: p2Name, avatarId: p2Avatar },
      ],
    }) : null

  const start = () => {
    const setup = configuredSetup()
    if (setup) onConfirm(setup)
  }

  return <main className={styles.screen} aria-labelledby="competition-setup-title">
    <header className={styles.header}>
      <BrandButton className={styles.brand} label="Voltar" onClick={onBack} />
      <button className={styles.back} onClick={onBack} type="button">← Voltar</button>
    </header>

    <section className={styles.intro}>
      <span>Modo competição</span>
      <h1 id="competition-setup-title">Montar disputa</h1>
      <p>Mesmo aparelho, dois jogadores. Cada um escolhe um personagem e joga a sua vez.</p>
    </section>

    <div className={styles.body}>
      <section className={styles.block} aria-labelledby="format-label">
        <h2 id="format-label">Formato</h2>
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

      <section className={styles.block} aria-labelledby="rules-label">
        <h2 id="rules-label">Regras da partida</h2>
        <div className={styles.segment} role="group" aria-label="Modo de regras">
          <button
            type="button"
            className={styles.segmentBtn}
            data-active={rulesMode === 'classic' || undefined}
            onClick={() => setRulesMode('classic')}
          >
            Clássico
          </button>
          <button
            type="button"
            className={styles.segmentBtn}
            data-active={rulesMode === 'challenge' || undefined}
            onClick={() => setRulesMode('challenge')}
          >
            Desafio
          </button>
        </div>
      </section>

      <div className={styles.players}>
        <PlayerEditor
          title="Jogador 1"
          avatarId={p1Avatar}
          otherAvatar={p2Avatar}
          displayName={p1Name}
          onChange={setP1Avatar}
        />
        <PlayerEditor
          title="Jogador 2"
          avatarId={p2Avatar}
          otherAvatar={p1Avatar}
          displayName={p2Name}
          onChange={setP2Avatar}
        />
      </div>
    </div>

    <footer className={styles.footer}>
      <p className={styles.summary} aria-live="polite">
        <strong>Pronto para jogar:</strong> {summary}
      </p>
      {!canStart ? <p className={styles.footerHint} role="status">Escolham personagens diferentes.</p> : null}
      <button
        className={styles.cta}
        disabled={!canStart}
        onClick={start}
        type="button"
      >
        Começar disputa
        <b aria-hidden="true">→</b>
      </button>
      {onPrepareOffline ? <OfflinePreparation
        disabled={!canStart}
        requestKey={`competition:${format}:${rulesMode}`}
        onConfigurationChange={onInvalidateOffline}
        createRequest={async () => {
          const setup = configuredSetup()
          if (!setup) throw new Error('Escolham personagens diferentes antes de preparar a partida.')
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

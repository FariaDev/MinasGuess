import { useState } from 'react'
import { BrandNavbarMark } from '../../brand/Brand'
import {
  COMPETITION_AVATARS,
  COMPETITION_FORMAT_OPTIONS,
  competitionAvatarById,
  competitionFormatLabel,
  defaultAvatarForPlayer,
  type CompetitionAvatarId,
  type CompetitionFormat,
  type CompetitionSetup,
} from '../../competition'
import type { GameMode } from '../../game-core'
import { buildMatchRules, rulesForMode } from '../../game-core/rules'
import type { CustomPlayMode, CustomSetupValue } from '../CustomSetup'
import styles from './SetupPrototype.module.css'

type SetupTarget = 'competition' | 'custom'
type SetupVariant = 'tabletop' | 'ticket' | 'studio'

const ROUND_OPTIONS = [3, 6, 9] as const
const TIME_OPTIONS_S = [15, 20, 30, 45] as const
const HINT_OPTIONS = [0, 1, 2] as const
const PHOTO_OPTIONS = [1, 2] as const

type CustomKnobs = Readonly<{
  cityCount: (typeof ROUND_OPTIONS)[number]
  roundSeconds: (typeof TIME_OPTIONS_S)[number]
  maxHints: (typeof HINT_OPTIONS)[number]
  maxImages: (typeof PHOTO_OPTIONS)[number]
  totalClock: boolean
}>

export function SetupPrototype({
  target,
  variant,
  onBack,
  onConfirmCompetition,
  onConfirmCustom,
}: Readonly<{
  target: SetupTarget
  variant: SetupVariant
  onBack: () => void
  onConfirmCompetition: (setup: CompetitionSetup) => void
  onConfirmCustom: (setup: CustomSetupValue) => void
}>) {
  return <main className={styles.screen} data-variant={variant}>
    <PrototypeHeader target={target} variant={variant} onBack={onBack} />
    {target === 'competition'
      ? <CompetitionPrototype variant={variant} onConfirm={onConfirmCompetition} />
      : <CustomPrototype variant={variant} onConfirm={onConfirmCustom} />}
    <PrototypeSwitcher target={target} variant={variant} />
  </main>
}

function PrototypeHeader({
  target,
  variant,
  onBack,
}: Readonly<{
  target: SetupTarget
  variant: SetupVariant
  onBack: () => void
}>) {
  return <header className={styles.header}>
    <button className={styles.brand} onClick={onBack} type="button" aria-label="Voltar para os modos">
      <BrandNavbarMark />
    </button>
    <div className={styles.prototypeMeta} aria-label="Prévia atual">
      <span>Protótipo</span>
      <strong>{target === 'competition' ? 'Competição' : 'Personalizado'} · {variantLabel(variant)}</strong>
    </div>
    <button className={styles.back} onClick={onBack} type="button">← Modos</button>
  </header>
}

function CompetitionPrototype({
  variant,
  onConfirm,
}: Readonly<{
  variant: SetupVariant
  onConfirm: (setup: CompetitionSetup) => void
}>) {
  const [format, setFormat] = useState<CompetitionFormat>('single')
  const [rulesMode, setRulesMode] = useState<GameMode>('classic')
  const [p1Avatar, setP1Avatar] = useState<CompetitionAvatarId>(defaultAvatarForPlayer('p1'))
  const [p2Avatar, setP2Avatar] = useState<CompetitionAvatarId>(defaultAvatarForPlayer('p2'))
  const p1Name = competitionAvatarById(p1Avatar).name
  const p2Name = competitionAvatarById(p2Avatar).name
  const summary = `${competitionFormatLabel(format)} · ${modeLabel(rulesMode)} · ${p1Name} × ${p2Name}`

  const start = () => {
    if (p1Avatar === p2Avatar) return
    onConfirm({
      format,
      rulesMode,
      rules: rulesForMode(rulesMode),
      players: [
        { id: 'p1', displayName: p1Name, avatarId: p1Avatar },
        { id: 'p2', displayName: p2Name, avatarId: p2Avatar },
      ],
    })
  }

  return <section className={styles.competition} aria-labelledby="competition-prototype-title">
    <div className={styles.competitionIntro}>
      <p className={styles.eyebrow}>Modo competição</p>
      <h1 id="competition-prototype-title">Monte o duelo</h1>
      <p>Dois jogadores, um aparelho. Escolham os personagens e acertem os detalhes da disputa.</p>
    </div>

    <section className={styles.ruleDeck} aria-label="Regras da disputa">
      <ChoiceGroup
        label="Formato"
        value={format}
        options={COMPETITION_FORMAT_OPTIONS.map((option) => ({ value: option.id, label: option.label }))}
        onChange={setFormat}
      />
      <ChoiceGroup
        label="Estilo"
        value={rulesMode}
        options={[{ value: 'classic', label: 'Clássico' }, { value: 'challenge', label: 'Desafio' }]}
        onChange={setRulesMode}
      />
    </section>

    <section className={styles.versusStage} aria-label="Escolha dos jogadores">
      <PlayerPicker
        player="Jogador 1"
        avatarId={p1Avatar}
        otherAvatar={p2Avatar}
        onChange={setP1Avatar}
      />
      <div className={styles.versusMark} aria-hidden="true">
        <span>{variant === 'ticket' ? 'contra' : 'VS'}</span>
      </div>
      <PlayerPicker
        player="Jogador 2"
        avatarId={p2Avatar}
        otherAvatar={p1Avatar}
        onChange={setP2Avatar}
      />
    </section>

    <footer className={styles.competitionAction}>
      <p><span>Duelo pronto</span><strong>{summary}</strong></p>
      <button className={styles.primaryAction} type="button" onClick={start}>
        Começar disputa <b aria-hidden="true">→</b>
      </button>
    </footer>
  </section>
}

function CustomPrototype({
  variant,
  onConfirm,
}: Readonly<{
  variant: SetupVariant
  onConfirm: (setup: CustomSetupValue) => void
}>) {
  const [activeChapter, setActiveChapter] = useState(0)
  const [playMode, setPlayMode] = useState<CustomPlayMode>('solo')
  const [rulesMode, setRulesMode] = useState<GameMode>('classic')
  const [knobs, setKnobs] = useState<CustomKnobs>(() => knobsFromPreset('classic'))
  const [format, setFormat] = useState<CompetitionFormat>('single')
  const [p1Avatar, setP1Avatar] = useState<CompetitionAvatarId>(defaultAvatarForPlayer('p1'))
  const [p2Avatar, setP2Avatar] = useState<CompetitionAvatarId>(defaultAvatarForPlayer('p2'))
  const p1Name = competitionAvatarById(p1Avatar).name
  const p2Name = competitionAvatarById(p2Avatar).name
  const canStart = playMode === 'solo' || p1Avatar !== p2Avatar
  const summaries = [
    `${playMode === 'solo' ? 'Solo' : '1 vs 1'} · ${modeLabel(rulesMode)}${playMode === 'duel' ? ` · ${competitionFormatLabel(format)}` : ''}`,
    `${knobs.cityCount} rodadas · ${knobs.roundSeconds}s · ${knobs.totalClock ? 'relógio total' : 'sem relógio total'}`,
    `${hintLabel(knobs.maxHints)} · ${knobs.maxImages === 1 ? '1 foto' : '2 fotos'}${playMode === 'duel' ? ` · ${p1Name} × ${p2Name}` : ''}`,
  ] as const

  const applyPreset = (mode: GameMode) => {
    setRulesMode(mode)
    setKnobs(knobsFromPreset(mode))
  }

  const start = () => {
    if (!canStart) return
    const rules = buildMatchRules({
      roundDurationMs: knobs.roundSeconds * 1_000,
      cityCount: knobs.cityCount,
      maxHints: knobs.maxHints,
      maxImages: knobs.maxImages,
      totalClock: knobs.totalClock,
    })
    if (playMode === 'solo') {
      onConfirm({ playMode: 'solo', rulesMode, rules })
      return
    }
    onConfirm({
      playMode: 'duel',
      competition: {
        format,
        rulesMode,
        rules,
        players: [
          { id: 'p1', displayName: p1Name, avatarId: p1Avatar },
          { id: 'p2', displayName: p2Name, avatarId: p2Avatar },
        ],
      },
    })
  }

  return <section className={styles.custom} aria-labelledby="custom-prototype-title">
    <div className={styles.customIntro}>
      <p className={styles.eyebrow}>Modo personalizado</p>
      <h1 id="custom-prototype-title">Monte sua partida</h1>
      <p>Comece pela ideia da partida. Depois ajuste apenas o ritmo e as pistas.</p>
    </div>

    <div className={styles.customWorkspace}>
      <div className={styles.chapters}>
        <Chapter
          index={0}
          title="Base"
          summary={summaries[0]}
          activeChapter={activeChapter}
          onOpen={setActiveChapter}
        >
          <ChoiceGroup
            label="Quem joga"
            value={playMode}
            options={[{ value: 'solo', label: 'Solo' }, { value: 'duel', label: '1 vs 1' }]}
            onChange={setPlayMode}
          />
          <ChoiceGroup
            label="Estilo base"
            value={rulesMode}
            options={[{ value: 'classic', label: 'Clássico' }, { value: 'challenge', label: 'Desafio' }]}
            onChange={applyPreset}
          />
          {playMode === 'duel' ? <ChoiceGroup
            label="Formato da disputa"
            value={format}
            options={COMPETITION_FORMAT_OPTIONS.map((option) => ({ value: option.id, label: option.label }))}
            onChange={setFormat}
          /> : null}
          <ChapterContinue label="Ajustar ritmo" onClick={() => setActiveChapter(1)} />
        </Chapter>

        <Chapter
          index={1}
          title="Ritmo"
          summary={summaries[1]}
          activeChapter={activeChapter}
          onOpen={setActiveChapter}
        >
          <ChoiceGroup label="Rodadas" value={knobs.cityCount} options={ROUND_OPTIONS.map((value) => ({ value, label: String(value) }))} onChange={(cityCount) => setKnobs((current) => ({ ...current, cityCount }))} />
          <ChoiceGroup label="Tempo por rodada" value={knobs.roundSeconds} options={TIME_OPTIONS_S.map((value) => ({ value, label: `${value}s` }))} onChange={(roundSeconds) => setKnobs((current) => ({ ...current, roundSeconds }))} />
          <ChoiceGroup label="Relógio total" value={knobs.totalClock ? 'on' : 'off'} options={[{ value: 'off', label: 'Desligado' }, { value: 'on', label: 'Ligado' }]} onChange={(value) => setKnobs((current) => ({ ...current, totalClock: value === 'on' }))} />
          <p className={styles.contextNote}>{knobs.totalClock
            ? `A partida inteira terá ${knobs.cityCount * knobs.roundSeconds}s.`
            : 'Só o cronômetro de cada rodada conta.'}</p>
          <ChapterContinue label="Escolher pistas" onClick={() => setActiveChapter(2)} />
        </Chapter>

        <Chapter
          index={2}
          title={playMode === 'duel' ? 'Pistas e jogadores' : 'Pistas'}
          summary={summaries[2]}
          activeChapter={activeChapter}
          onOpen={setActiveChapter}
        >
          <ChoiceGroup label="Dicas por rodada" value={knobs.maxHints} options={HINT_OPTIONS.map((value) => ({ value, label: value === 0 ? 'Nenhuma' : String(value) }))} onChange={(maxHints) => setKnobs((current) => ({ ...current, maxHints }))} />
          <ChoiceGroup label="Fotos por rodada" value={knobs.maxImages} options={PHOTO_OPTIONS.map((value) => ({ value, label: `${value} foto${value > 1 ? 's' : ''}` }))} onChange={(maxImages) => setKnobs((current) => ({ ...current, maxImages }))} />
          {playMode === 'duel' ? <div className={styles.customPlayers}>
            <PlayerPicker player="Jogador 1" avatarId={p1Avatar} otherAvatar={p2Avatar} onChange={setP1Avatar} compact />
            <PlayerPicker player="Jogador 2" avatarId={p2Avatar} otherAvatar={p1Avatar} onChange={setP2Avatar} compact />
          </div> : null}
        </Chapter>
      </div>

      <aside className={styles.receipt} aria-label="Resumo da partida">
        <div className={styles.receiptHead}>
          <span>Configuração atual</span>
          <strong>{variant === 'tabletop' ? 'MG–06' : variant === 'ticket' ? 'Bilhete 06' : 'Canal 06'}</strong>
        </div>
        <h2>{playMode === 'solo' ? 'Partida solo' : 'Duelo personalizado'}</h2>
        <dl>
          <div><dt>Base</dt><dd>{summaries[0]}</dd></div>
          <div><dt>Ritmo</dt><dd>{summaries[1]}</dd></div>
          <div><dt>Pistas</dt><dd>{summaries[2]}</dd></div>
        </dl>
        {!canStart ? <p className={styles.validation} role="status">Escolha personagens diferentes.</p> : null}
        <button className={styles.primaryAction} disabled={!canStart} type="button" onClick={start}>
          {playMode === 'solo' ? 'Começar partida' : 'Começar disputa'} <b aria-hidden="true">→</b>
        </button>
      </aside>
    </div>
  </section>
}

function Chapter({
  index,
  title,
  summary,
  activeChapter,
  onOpen,
  children,
}: Readonly<{
  index: number
  title: string
  summary: string
  activeChapter: number
  onOpen: (index: number) => void
  children: React.ReactNode
}>) {
  const expanded = activeChapter === index
  return <section className={styles.chapter} data-expanded={expanded || undefined}>
    <button
      className={styles.chapterHead}
      type="button"
      aria-expanded={expanded}
      aria-controls={`custom-chapter-${index}`}
      onClick={() => onOpen(index)}
    >
      <span className={styles.chapterNumber}>0{index + 1}</span>
      <span className={styles.chapterTitle}>{title}</span>
      <span className={styles.chapterSummary}>{summary}</span>
      <b aria-hidden="true">{expanded ? '−' : '+'}</b>
    </button>
    {expanded ? <div className={styles.chapterBody} id={`custom-chapter-${index}`}>
      {children}
    </div> : null}
  </section>
}

function ChapterContinue({ label, onClick }: Readonly<{ label: string; onClick: () => void }>) {
  return <button className={styles.chapterContinue} type="button" onClick={onClick}>{label} <span aria-hidden="true">↓</span></button>
}

function ChoiceGroup<Value extends string | number>({
  label,
  value,
  options,
  onChange,
}: Readonly<{
  label: string
  value: Value
  options: readonly Readonly<{ value: Value; label: string }>[]
  onChange: (value: Value) => void
}>) {
  return <fieldset className={styles.choiceGroup}>
    <legend>{label}</legend>
    <div className={styles.choiceOptions} data-count={options.length}>
      {options.map((option) => <button
        key={String(option.value)}
        type="button"
        className={styles.choice}
        aria-pressed={value === option.value}
        data-active={value === option.value || undefined}
        onClick={() => onChange(option.value)}
      >
        <span>{option.label}</span>
        <i aria-hidden="true" />
      </button>)}
    </div>
  </fieldset>
}

function PlayerPicker({
  player,
  avatarId,
  otherAvatar,
  onChange,
  compact = false,
}: Readonly<{
  player: string
  avatarId: CompetitionAvatarId
  otherAvatar: CompetitionAvatarId
  onChange: (avatar: CompetitionAvatarId) => void
  compact?: boolean
}>) {
  const selectedAvatar = competitionAvatarById(avatarId)
  return <section className={styles.player} data-compact={compact || undefined} aria-label={player}>
    <div className={styles.playerPortrait}>
      <p>{player}</p>
      <img src={selectedAvatar.assetSrc} alt="" width={180} height={180} />
      <h2>{selectedAvatar.name}</h2>
    </div>
    <div className={styles.avatarRail} role="radiogroup" aria-label={`Personagem de ${player}`}>
      {COMPETITION_AVATARS.map((avatar) => {
        const selected = avatar.id === avatarId
        const taken = avatar.id === otherAvatar
        return <button
          key={avatar.id}
          className={styles.avatarChoice}
          type="button"
          role="radio"
          aria-checked={selected}
          aria-label={taken ? `${avatar.name} (já escolhido)` : avatar.name}
          disabled={taken}
          data-selected={selected || undefined}
          onClick={() => onChange(avatar.id)}
        >
          <img src={avatar.assetSrc} alt="" width={48} height={48} />
          <span>{avatar.name}</span>
        </button>
      })}
    </div>
  </section>
}

function PrototypeSwitcher({ target, variant }: Readonly<{ target: SetupTarget; variant: SetupVariant }>) {
  const variants: readonly SetupVariant[] = ['tabletop', 'ticket', 'studio']
  return <details className={styles.switcher}>
    <summary>
      <span>SETUPS</span>
      <strong>{target === 'competition' ? 'Competição' : 'Personalizado'} · {variantLabel(variant)}</strong>
      <b aria-hidden="true">↑</b>
    </summary>
    <nav className={styles.switcherMenu} aria-label="Alternar protótipos">
      <div className={styles.switcherTargets}>
        <a href={prototypeHref('competition', variant)} aria-current={target === 'competition' ? 'page' : undefined}>Competição</a>
        <a href={prototypeHref('custom', variant)} aria-current={target === 'custom' ? 'page' : undefined}>Personalizado</a>
      </div>
      <div className={styles.switcherVariants}>
        {variants.map((item) => <a
          href={prototypeHref(target, item)}
          key={item}
          aria-current={variant === item ? 'page' : undefined}
        >{variantLabel(item)}</a>)}
      </div>
    </nav>
  </details>
}

function knobsFromPreset(mode: GameMode): CustomKnobs {
  const preset = rulesForMode(mode)
  return {
    cityCount: 6,
    roundSeconds: (preset.roundDurationMs / 1_000) as CustomKnobs['roundSeconds'],
    maxHints: preset.maxHints as CustomKnobs['maxHints'],
    maxImages: preset.maxImages as CustomKnobs['maxImages'],
    totalClock: preset.totalDurationMs !== null,
  }
}

function hintLabel(hints: number): string {
  if (hints === 0) return 'sem dicas'
  return `${hints} dica${hints > 1 ? 's' : ''}`
}

function modeLabel(mode: GameMode): string {
  return mode === 'challenge' ? 'Desafio' : 'Clássico'
}

function variantLabel(variant: SetupVariant): string {
  if (variant === 'tabletop') return 'Mesa'
  if (variant === 'ticket') return 'Bilhete'
  return 'Estúdio'
}

function prototypeHref(target: SetupTarget, variant: SetupVariant): string {
  return `?screen=modes&prototype=${target}&variant=${variant}`
}

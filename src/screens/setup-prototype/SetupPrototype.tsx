import { useState } from 'react'
import type { ReactNode } from 'react'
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
  const activeVariant = target === 'custom' ? 'tabletop' : variant
  return <main className={styles.screen} data-target={target} data-variant={activeVariant}>
    <PrototypeHeader target={target} variant={activeVariant} onBack={onBack} />
    {target === 'competition'
      ? <CompetitionPrototype variant={activeVariant} onConfirm={onConfirmCompetition} />
      : <CustomPrototype onConfirm={onConfirmCustom} />}
    <PrototypeSwitcher target={target} variant={activeVariant} />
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
      <strong>{target === 'competition' ? 'Competição' : 'Personalizado'} · {variantLabel(target, variant)}</strong>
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
  onConfirm,
}: Readonly<{
  onConfirm: (setup: CustomSetupValue) => void
}>) {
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

  const viewProps: CustomViewProps = {
    playMode,
    rulesMode,
    knobs,
    format,
    p1Avatar,
    p2Avatar,
    p1Name,
    p2Name,
    summaries,
    canStart,
    onPlayMode: setPlayMode,
    onPreset: applyPreset,
    onFormat: setFormat,
    onCityCount: (cityCount) => setKnobs((current) => ({ ...current, cityCount })),
    onRoundSeconds: (roundSeconds) => setKnobs((current) => ({ ...current, roundSeconds })),
    onTotalClock: (totalClock) => setKnobs((current) => ({ ...current, totalClock })),
    onMaxHints: (maxHints) => setKnobs((current) => ({ ...current, maxHints })),
    onMaxImages: (maxImages) => setKnobs((current) => ({ ...current, maxImages })),
    onP1Avatar: setP1Avatar,
    onP2Avatar: setP2Avatar,
    onStart: start,
  }

  return <section className={styles.custom} aria-labelledby="custom-prototype-title">
    <div className={styles.customIntro}>
      <p className={styles.eyebrow}>Modo personalizado</p>
      <h1 id="custom-prototype-title">Monte sua partida</h1>
      <p>Ajuste o que importa e revise tudo antes de começar.</p>
    </div>
    <CustomForm {...viewProps} />
  </section>
}

type CustomViewProps = Readonly<{
  playMode: CustomPlayMode
  rulesMode: GameMode
  knobs: CustomKnobs
  format: CompetitionFormat
  p1Avatar: CompetitionAvatarId
  p2Avatar: CompetitionAvatarId
  p1Name: string
  p2Name: string
  summaries: readonly [string, string, string]
  canStart: boolean
  onPlayMode: (value: CustomPlayMode) => void
  onPreset: (value: GameMode) => void
  onFormat: (value: CompetitionFormat) => void
  onCityCount: (value: CustomKnobs['cityCount']) => void
  onRoundSeconds: (value: CustomKnobs['roundSeconds']) => void
  onTotalClock: (value: boolean) => void
  onMaxHints: (value: CustomKnobs['maxHints']) => void
  onMaxImages: (value: CustomKnobs['maxImages']) => void
  onP1Avatar: (value: CompetitionAvatarId) => void
  onP2Avatar: (value: CompetitionAvatarId) => void
  onStart: () => void
}>

function CustomForm(props: CustomViewProps) {
  return <form className={styles.formSheet} onSubmit={(event) => { event.preventDefault(); props.onStart() }}>
    <div className={styles.formSections}>
      <FormSection number="01" title="Base" description="O ponto de partida da sua partida.">
        <FormChoiceGroup label="Quem joga" hint="Solo ou no mesmo aparelho." value={props.playMode} options={[{ value: 'solo', label: 'Solo' }, { value: 'duel', label: '1 vs 1' }]} onChange={props.onPlayMode} />
        <FormChoiceGroup label="Estilo base" hint="Define o ritmo inicial das regras." value={props.rulesMode} options={[{ value: 'classic', label: 'Clássico' }, { value: 'challenge', label: 'Desafio' }]} onChange={props.onPreset} />
      </FormSection>

      <FormSection number="02" title="Ritmo" description="Quantas cidades entram e quanto tempo cada uma recebe.">
        <FormChoiceGroup label="Rodadas" value={props.knobs.cityCount} options={ROUND_OPTIONS.map((value) => ({ value, label: String(value) }))} onChange={props.onCityCount} />
        <FormChoiceGroup label="Tempo por rodada" value={props.knobs.roundSeconds} options={TIME_OPTIONS_S.map((value) => ({ value, label: `${value}s` }))} onChange={props.onRoundSeconds} />
        <FormChoiceGroup
          wide
          label="Relógio total"
          hint={props.knobs.totalClock ? `${props.knobs.cityCount * props.knobs.roundSeconds}s para a partida inteira.` : 'Somente o tempo de cada rodada conta.'}
          value={props.knobs.totalClock ? 'on' : 'off'}
          options={[{ value: 'off', label: 'Desligado' }, { value: 'on', label: 'Ligado' }]}
          onChange={(value) => props.onTotalClock(value === 'on')}
        />
      </FormSection>

      <FormSection number="03" title="Pistas" description="Quanta ajuda o olhar recebe em cada cidade.">
        <FormChoiceGroup label="Dicas por rodada" value={props.knobs.maxHints} options={HINT_OPTIONS.map((value) => ({ value, label: value === 0 ? 'Nenhuma' : String(value) }))} onChange={props.onMaxHints} />
        <FormChoiceGroup label="Fotos por rodada" value={props.knobs.maxImages} options={PHOTO_OPTIONS.map((value) => ({ value, label: `${value} foto${value > 1 ? 's' : ''}` }))} onChange={props.onMaxImages} />
      </FormSection>

      {props.playMode === 'duel' ? <FormSection number="04" title="Disputa" description="Formato e personagens do confronto local." conditional>
        <FormChoiceGroup wide label="Formato" value={props.format} options={formatOptions()} onChange={props.onFormat} />
        <CustomPlayers {...props} />
      </FormSection> : null}
    </div>

    <footer className={styles.formFooter}>
      <p><span>Sua partida</span><strong>{props.summaries.join(' · ')}</strong></p>
      {!props.canStart ? <small role="status">Escolha personagens diferentes.</small> : null}
      <button className={styles.primaryAction} disabled={!props.canStart} type="submit">
        {props.playMode === 'solo' ? 'Começar partida' : 'Começar disputa'} <b aria-hidden="true">→</b>
      </button>
    </footer>
  </form>
}

function FormSection({ number, title, description, conditional = false, children }: Readonly<{
  number: string
  title: string
  description: string
  conditional?: boolean
  children: ReactNode
}>) {
  return <section className={styles.formSection} data-conditional={conditional || undefined} aria-labelledby={`custom-section-${number}`}>
    <header>
      <span>{number}</span>
      <div>
        <h2 id={`custom-section-${number}`}>{title}</h2>
        <p>{description}</p>
      </div>
    </header>
    <div className={styles.formFields}>{children}</div>
  </section>
}

function FormChoiceGroup<Value extends string | number>({ label, hint, value, options, onChange, wide = false }: Readonly<{
  label: string
  hint?: string
  value: Value
  options: readonly Readonly<{ value: Value; label: string }>[]
  onChange: (value: Value) => void
  wide?: boolean
}>) {
  return <fieldset className={styles.formField} data-wide={wide || undefined}>
    <legend>{label}</legend>
    {hint ? <p>{hint}</p> : null}
    <div className={styles.formOptions} data-count={options.length}>
      {options.map((option) => <button
        key={String(option.value)}
        type="button"
        aria-pressed={value === option.value}
        data-active={value === option.value || undefined}
        onClick={() => onChange(option.value)}
      >{option.label}</button>)}
    </div>
  </fieldset>
}

function CustomPlayers(props: CustomViewProps) {
  return <div className={styles.customPlayers}>
    <PlayerPicker player="Jogador 1" avatarId={props.p1Avatar} otherAvatar={props.p2Avatar} onChange={props.onP1Avatar} compact />
    <PlayerPicker player="Jogador 2" avatarId={props.p2Avatar} otherAvatar={props.p1Avatar} onChange={props.onP2Avatar} compact />
  </div>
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
  const variants: readonly SetupVariant[] = target === 'competition' ? ['tabletop', 'ticket', 'studio'] : ['tabletop']
  return <details className={styles.switcher}>
    <summary aria-label="Abrir seletor de protótipos">
      <span>SETUPS</span>
      <strong>{target === 'competition' ? 'Competição' : 'Personalizado'} · {variantLabel(target, variant)}</strong>
      <b aria-hidden="true">↑</b>
    </summary>
    <nav className={styles.switcherMenu} aria-label="Alternar protótipos">
      <div className={styles.switcherTargets}>
        <a href={prototypeHref('competition', 'tabletop')} aria-current={target === 'competition' ? 'page' : undefined}>Competição</a>
        <a href={prototypeHref('custom', 'tabletop')} aria-current={target === 'custom' ? 'page' : undefined}>Personalizado</a>
      </div>
      <div className={styles.switcherVariants}>
        {variants.map((item) => <a
          href={prototypeHref(target, item)}
          key={item}
          aria-current={variant === item ? 'page' : undefined}
        >{variantLabel(target, item)}</a>)}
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

function formatOptions() {
  return COMPETITION_FORMAT_OPTIONS.map((option) => ({ value: option.id, label: option.label }))
}

function hintLabel(hints: number): string {
  if (hints === 0) return 'sem dicas'
  return `${hints} dica${hints > 1 ? 's' : ''}`
}

function modeLabel(mode: GameMode): string {
  return mode === 'challenge' ? 'Desafio' : 'Clássico'
}

function variantLabel(target: SetupTarget, variant: SetupVariant): string {
  if (target === 'competition') {
    if (variant === 'tabletop') return 'Mesa'
    if (variant === 'ticket') return 'Bilhete'
    return 'Estúdio'
  }
  return 'Formulário'
}

function prototypeHref(target: SetupTarget, variant: SetupVariant): string {
  return `?screen=modes&prototype=${target}&variant=${variant}`
}

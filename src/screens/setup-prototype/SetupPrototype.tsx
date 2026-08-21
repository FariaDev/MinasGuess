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
  return <main className={styles.screen} data-target={target} data-variant={variant}>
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
  variant,
  onConfirm,
}: Readonly<{
  variant: SetupVariant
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

  return <section className={styles.custom} aria-labelledby="custom-prototype-title" data-custom-variant={variant}>
    <div className={styles.customIntro}>
      <p className={styles.eyebrow}>Modo personalizado</p>
      <h1 id="custom-prototype-title">Monte sua partida</h1>
      <p>Escolha o essencial agora. O resto aparece somente quando você pedir.</p>
    </div>
    {variant === 'tabletop'
      ? <CustomRoute {...viewProps} />
      : variant === 'ticket'
        ? <CustomSentence {...viewProps} />
        : <CustomDial {...viewProps} />}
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

function CustomRoute(props: CustomViewProps) {
  const [step, setStep] = useState(0)
  const titles = ['A partida', 'O ritmo', props.playMode === 'duel' ? 'Pistas e jogadores' : 'As pistas'] as const
  const descriptions = [
    'Defina quem joga e de qual modo a partida parte.',
    'Escolha quantas cidades entram e quanto tempo cada uma recebe.',
    'Decida quanta ajuda o olhar terá durante a rodada.',
  ] as const

  return <div className={styles.routeWorkspace}>
    <nav className={styles.routeProgress} aria-label="Etapas da configuração">
      {titles.map((title, index) => <button
        key={title}
        type="button"
        aria-current={step === index ? 'step' : undefined}
        onClick={() => setStep(index)}
      ><span>0{index + 1}</span>{title}</button>)}
    </nav>

    <section className={styles.routeStage} aria-live="polite">
      <p className={styles.routeCount}>Etapa {step + 1} de 3</p>
      <h2>{titles[step]}</h2>
      <p className={styles.routeDescription}>{descriptions[step]}</p>
      <div className={styles.routeControls}>
        {step === 0 ? <>
          <ChoiceGroup label="Quem joga" value={props.playMode} options={[{ value: 'solo', label: 'Solo' }, { value: 'duel', label: '1 vs 1' }]} onChange={props.onPlayMode} />
          <ChoiceGroup label="Estilo base" value={props.rulesMode} options={[{ value: 'classic', label: 'Clássico' }, { value: 'challenge', label: 'Desafio' }]} onChange={props.onPreset} />
          {props.playMode === 'duel' ? <ChoiceGroup label="Formato da disputa" value={props.format} options={formatOptions()} onChange={props.onFormat} /> : null}
        </> : null}
        {step === 1 ? <>
          <ChoiceGroup label="Rodadas" value={props.knobs.cityCount} options={ROUND_OPTIONS.map((value) => ({ value, label: String(value) }))} onChange={props.onCityCount} />
          <ChoiceGroup label="Tempo por rodada" value={props.knobs.roundSeconds} options={TIME_OPTIONS_S.map((value) => ({ value, label: `${value}s` }))} onChange={props.onRoundSeconds} />
          <ChoiceGroup label="Relógio total" value={props.knobs.totalClock ? 'on' : 'off'} options={[{ value: 'off', label: 'Desligado' }, { value: 'on', label: 'Ligado' }]} onChange={(value) => props.onTotalClock(value === 'on')} />
        </> : null}
        {step === 2 ? <>
          <ChoiceGroup label="Dicas por rodada" value={props.knobs.maxHints} options={HINT_OPTIONS.map((value) => ({ value, label: value === 0 ? 'Nenhuma' : String(value) }))} onChange={props.onMaxHints} />
          <ChoiceGroup label="Fotos por rodada" value={props.knobs.maxImages} options={PHOTO_OPTIONS.map((value) => ({ value, label: `${value} foto${value > 1 ? 's' : ''}` }))} onChange={props.onMaxImages} />
          {props.playMode === 'duel' ? <CustomPlayers {...props} /> : null}
        </> : null}
      </div>
      <div className={styles.routeNavigation}>
        {step > 0 ? <button type="button" onClick={() => setStep(step - 1)}>← Voltar</button> : <span />}
        {step < 2 ? <button type="button" onClick={() => setStep(step + 1)}>Continuar →</button> : null}
      </div>
    </section>
    <CustomLaunchBar {...props} />
  </div>
}

type SentenceField = 'players' | 'style' | 'format' | 'rounds' | 'time' | 'hints' | 'photos' | 'clock' | 'avatars'

function CustomSentence(props: CustomViewProps) {
  const [field, setField] = useState<SentenceField>('players')
  return <div className={styles.sentenceWorkspace}>
    <p className={styles.sentenceLead}>Complete a partida como quem completa uma frase.</p>
    <p className={styles.ruleSentence}>
      Quero jogar <SentenceToken active={field === 'players'} onClick={() => setField('players')}>{props.playMode === 'solo' ? 'solo' : '1 vs 1'}</SentenceToken>
      {' '}no estilo <SentenceToken active={field === 'style'} onClick={() => setField('style')}>{modeLabel(props.rulesMode)}</SentenceToken>
      {props.playMode === 'duel' ? <> em <span className={styles.sentenceUnit}><SentenceToken active={field === 'format'} onClick={() => setField('format')}>{competitionFormatLabel(props.format).toLocaleLowerCase('pt-BR')}</SentenceToken>,</span></> : ','}
      {' '}passando por <span className={styles.sentenceUnit}><SentenceToken active={field === 'rounds'} onClick={() => setField('rounds')}>{props.knobs.cityCount} cidades</SentenceToken>,</span>
      {' '}com <span className={styles.sentenceUnit}><SentenceToken active={field === 'time'} onClick={() => setField('time')}>{props.knobs.roundSeconds}s</SentenceToken> para olhar,</span>
      <SentenceToken active={field === 'hints'} onClick={() => setField('hints')}>{hintLabel(props.knobs.maxHints)}</SentenceToken> e
      <SentenceToken active={field === 'photos'} onClick={() => setField('photos')}>{props.knobs.maxImages} foto{props.knobs.maxImages > 1 ? 's' : ''}</SentenceToken> por rodada.
    </p>

    <section className={styles.sentenceEditor} aria-live="polite">
      <p className={styles.eyebrow}>Alterando</p>
      <h2>{sentenceFieldLabel(field)}</h2>
      <SentenceFieldControl field={field} props={props} onField={setField} />
    </section>
    <div className={styles.sentenceExtras}>
      <button type="button" data-active={field === 'clock' || undefined} onClick={() => setField('clock')}>Relógio total: {props.knobs.totalClock ? 'ligado' : 'desligado'}</button>
      {props.playMode === 'duel' ? <button type="button" data-active={field === 'avatars' || undefined} onClick={() => setField('avatars')}>{props.p1Name} × {props.p2Name}</button> : null}
    </div>
    <CustomLaunchBar {...props} />
  </div>
}

function SentenceToken({ active, onClick, children }: Readonly<{ active: boolean; onClick: () => void; children: ReactNode }>) {
  return <button type="button" data-active={active || undefined} onClick={onClick}>{children}</button>
}

function SentenceFieldControl({ field, props, onField }: Readonly<{ field: SentenceField; props: CustomViewProps; onField: (field: SentenceField) => void }>) {
  if (field === 'players') return <ChoiceGroup label="Quem joga" value={props.playMode} options={[{ value: 'solo', label: 'Solo' }, { value: 'duel', label: '1 vs 1' }]} onChange={(value) => { props.onPlayMode(value); if (value === 'duel') onField('format') }} />
  if (field === 'style') return <ChoiceGroup label="Estilo base" value={props.rulesMode} options={[{ value: 'classic', label: 'Clássico' }, { value: 'challenge', label: 'Desafio' }]} onChange={props.onPreset} />
  if (field === 'format') return <ChoiceGroup label="Formato da disputa" value={props.format} options={formatOptions()} onChange={props.onFormat} />
  if (field === 'rounds') return <ChoiceGroup label="Rodadas" value={props.knobs.cityCount} options={ROUND_OPTIONS.map((value) => ({ value, label: String(value) }))} onChange={props.onCityCount} />
  if (field === 'time') return <ChoiceGroup label="Tempo por rodada" value={props.knobs.roundSeconds} options={TIME_OPTIONS_S.map((value) => ({ value, label: `${value}s` }))} onChange={props.onRoundSeconds} />
  if (field === 'hints') return <ChoiceGroup label="Dicas por rodada" value={props.knobs.maxHints} options={HINT_OPTIONS.map((value) => ({ value, label: value === 0 ? 'Nenhuma' : String(value) }))} onChange={props.onMaxHints} />
  if (field === 'photos') return <ChoiceGroup label="Fotos por rodada" value={props.knobs.maxImages} options={PHOTO_OPTIONS.map((value) => ({ value, label: `${value} foto${value > 1 ? 's' : ''}` }))} onChange={props.onMaxImages} />
  if (field === 'clock') return <ChoiceGroup label="Relógio total" value={props.knobs.totalClock ? 'on' : 'off'} options={[{ value: 'off', label: 'Desligado' }, { value: 'on', label: 'Ligado' }]} onChange={(value) => props.onTotalClock(value === 'on')} />
  return <CustomPlayers {...props} />
}

type DialField = Readonly<{
  id: string
  label: string
  value: string
  options?: readonly Readonly<{ label: string; onSelect: () => void }>[]
  players?: boolean
}>

function CustomDial(props: CustomViewProps) {
  const [requestedIndex, setRequestedIndex] = useState(0)
  const fields = dialFields(props)
  const fieldIndex = Math.min(requestedIndex, fields.length - 1)
  const field = fields[fieldIndex]!
  const optionIndex = field.options?.findIndex((option) => option.label === field.value) ?? -1
  const changeOption = (direction: -1 | 1) => {
    if (!field.options?.length) return
    const nextIndex = (optionIndex + direction + field.options.length) % field.options.length
    field.options[nextIndex]?.onSelect()
  }

  return <div className={styles.dialWorkspace}>
    <nav className={styles.dialIndex} aria-label="Regras personalizadas">
      {fields.map((item, index) => <button
        key={item.id}
        type="button"
        aria-current={fieldIndex === index ? 'true' : undefined}
        onClick={() => setRequestedIndex(index)}
      ><span>{item.label}</span><strong>{item.value}</strong></button>)}
    </nav>
    <section className={styles.dialControl} aria-live="polite">
      <p>Regra {fieldIndex + 1} de {fields.length}</p>
      <h2>{field.label}</h2>
      {field.players ? <CustomPlayers {...props} /> : <div className={styles.ruleDrum}>
        <button type="button" aria-label={`Valor anterior de ${field.label}`} onClick={() => changeOption(-1)}>←</button>
        <strong>{field.value}</strong>
        <button type="button" aria-label={`Próximo valor de ${field.label}`} onClick={() => changeOption(1)}>→</button>
      </div>}
      <div className={styles.dialDots} aria-hidden="true">
        {field.options?.map((option) => <i key={option.label} data-active={option.label === field.value || undefined} />)}
      </div>
    </section>
    <CustomLaunchBar {...props} />
  </div>
}

function CustomPlayers(props: CustomViewProps) {
  return <div className={styles.customPlayers}>
    <PlayerPicker player="Jogador 1" avatarId={props.p1Avatar} otherAvatar={props.p2Avatar} onChange={props.onP1Avatar} compact />
    <PlayerPicker player="Jogador 2" avatarId={props.p2Avatar} otherAvatar={props.p1Avatar} onChange={props.onP2Avatar} compact />
  </div>
}

function CustomLaunchBar(props: CustomViewProps) {
  return <footer className={styles.customLaunch}>
    <p><span>Partida pronta</span><strong>{props.summaries.join(' · ')}</strong></p>
    {!props.canStart ? <small role="status">Escolha personagens diferentes.</small> : null}
    <button className={styles.primaryAction} disabled={!props.canStart} type="button" onClick={props.onStart}>
      {props.playMode === 'solo' ? 'Começar partida' : 'Começar disputa'} <b aria-hidden="true">→</b>
    </button>
  </footer>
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
    <summary aria-label="Abrir seletor de protótipos">
      <span>SETUPS</span>
      <strong>{target === 'competition' ? 'Competição' : 'Personalizado'} · {variantLabel(target, variant)}</strong>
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

function sentenceFieldLabel(field: SentenceField): string {
  if (field === 'players') return 'Quem joga'
  if (field === 'style') return 'Estilo base'
  if (field === 'format') return 'Formato da disputa'
  if (field === 'rounds') return 'Quantidade de cidades'
  if (field === 'time') return 'Tempo para olhar'
  if (field === 'hints') return 'Dicas por rodada'
  if (field === 'photos') return 'Fotos por rodada'
  if (field === 'clock') return 'Relógio total'
  return 'Jogadores'
}

function dialFields(props: CustomViewProps): readonly DialField[] {
  const fields: DialField[] = [
    {
      id: 'players',
      label: 'Quem joga',
      value: props.playMode === 'solo' ? 'Solo' : '1 vs 1',
      options: [
        { label: 'Solo', onSelect: () => props.onPlayMode('solo') },
        { label: '1 vs 1', onSelect: () => props.onPlayMode('duel') },
      ],
    },
    {
      id: 'style',
      label: 'Estilo base',
      value: modeLabel(props.rulesMode),
      options: [
        { label: 'Clássico', onSelect: () => props.onPreset('classic') },
        { label: 'Desafio', onSelect: () => props.onPreset('challenge') },
      ],
    },
  ]
  if (props.playMode === 'duel') fields.push({
    id: 'format',
    label: 'Formato da disputa',
    value: competitionFormatLabel(props.format),
    options: COMPETITION_FORMAT_OPTIONS.map((option) => ({ label: option.label, onSelect: () => props.onFormat(option.id) })),
  })
  fields.push(
    {
      id: 'rounds',
      label: 'Quantidade de cidades',
      value: `${props.knobs.cityCount} rodadas`,
      options: ROUND_OPTIONS.map((value) => ({ label: `${value} rodadas`, onSelect: () => props.onCityCount(value) })),
    },
    {
      id: 'time',
      label: 'Tempo para olhar',
      value: `${props.knobs.roundSeconds}s`,
      options: TIME_OPTIONS_S.map((value) => ({ label: `${value}s`, onSelect: () => props.onRoundSeconds(value) })),
    },
    {
      id: 'hints',
      label: 'Dicas por rodada',
      value: props.knobs.maxHints === 0 ? 'Nenhuma' : String(props.knobs.maxHints),
      options: HINT_OPTIONS.map((value) => ({ label: value === 0 ? 'Nenhuma' : String(value), onSelect: () => props.onMaxHints(value) })),
    },
    {
      id: 'photos',
      label: 'Fotos por rodada',
      value: `${props.knobs.maxImages} foto${props.knobs.maxImages > 1 ? 's' : ''}`,
      options: PHOTO_OPTIONS.map((value) => ({ label: `${value} foto${value > 1 ? 's' : ''}`, onSelect: () => props.onMaxImages(value) })),
    },
    {
      id: 'clock',
      label: 'Relógio total',
      value: props.knobs.totalClock ? 'Ligado' : 'Desligado',
      options: [
        { label: 'Desligado', onSelect: () => props.onTotalClock(false) },
        { label: 'Ligado', onSelect: () => props.onTotalClock(true) },
      ],
    },
  )
  if (props.playMode === 'duel') fields.push({
    id: 'avatars',
    label: 'Jogadores',
    value: `${props.p1Name} × ${props.p2Name}`,
    players: true,
  })
  return fields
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
  if (variant === 'tabletop') return 'Roteiro'
  if (variant === 'ticket') return 'Frase'
  return 'Disco'
}

function prototypeHref(target: SetupTarget, variant: SetupVariant): string {
  return `?screen=modes&prototype=${target}&variant=${variant}`
}

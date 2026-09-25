import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { BrandButton } from '../brand/Brand'
import { FETIMONS } from '../collectibles/catalog'
import { currentClueMedia } from '../content/asset-loader'
import { requireAttributionBundle, testAttributionBundle } from '../content/attribution-loader'
import { hasCityGuide } from '../content/city-guides'
import { cityNotebookEntry } from '../content/city-notebook'
import type { AttributionBundle, ContentManifest } from '../content/schema'
import { ACHIEVEMENT_CATALOG, type AchievementProgress } from '../persistence/achievements'
import { inspectBackupFile, type BackupImportResult, type BackupSummary } from '../persistence/backup'
import type { FetimonCollectionProgress } from '../persistence/fetimon-collection'
import { SECRET_CATALOG, type SecretsProgress } from '../persistence/secrets'
import type { TravelProgress } from '../persistence/travel-stamp'
import type { CityTravelIntent, TravelIntentProgress } from '../persistence/travel-intent'
import { selectReviewCities, type ReviewCity } from '../persistence/review-cities'
import type { ReplayProfile } from '../persistence/replay-profile'
import { CityNotebook } from './CityNotebook'
import { CollectionJokerCard, type CollectionJokerCardPort } from './CollectionJokerCard'
import { passportSealLabel } from './passport-seal'
import { ResponsiveImage } from './ResponsiveImage'
import styles from './collection-prototype/CollectionPrototype.module.css'

export type CollectionBackupPort = Readonly<{
  /** Returns false when the browser could not create/download the copy. */
  onExport: () => boolean
  onRestoreFile: (file: File) => Promise<BackupImportResult>
  /** True after five persisted partidas since the last successful checkpoint. */
  reminderDue?: boolean
}>

export type StampFilter = 'todas' | 'descobertas' | 'bloqueadas'

const STAMP_FILTERS: readonly { id: StampFilter; label: string }[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'descobertas', label: 'Descobertas' },
  { id: 'bloqueadas', label: 'Bloqueadas' },
]

const EMPTY_TRAVEL_INTENT: TravelIntentProgress = { version: 1, intents: {} }

/** The approved Album direction, backed by this browser's real progress. */
export function Collection({
  content,
  fetimons,
  travel,
  travelIntent = EMPTY_TRAVEL_INTENT,
  achievements,
  secrets,
  replayProfile,
  attributionBundle: attributionBundleProp = testAttributionBundle,
  backup,
  jokerCard,
  onBack,
  onPlay,
  onTravelIntentChange = () => undefined,
  onOpenCityGuide,
}: Readonly<{
  content: ContentManifest
  fetimons: FetimonCollectionProgress
  travel: TravelProgress
  travelIntent?: TravelIntentProgress
  achievements: AchievementProgress
  secrets: SecretsProgress
  replayProfile?: ReplayProfile
  attributionBundle?: AttributionBundle | null
  backup?: CollectionBackupPort
  /** Single-use discovery card; the Album itself stays exactly as it is. */
  jokerCard?: CollectionJokerCardPort
  onBack: () => void
  onPlay: () => void
  onTravelIntentChange?: (cityId: string, intent: CityTravelIntent | null) => void
  /** Opens the published visit guide of a city, when it has one. */
  onOpenCityGuide?: (cityId: string) => void
}>) {
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null)
  const [stampFilter, setStampFilter] = useState<StampFilter>('todas')
  const notebookTriggerRef = useRef<HTMLButtonElement>(null)
  const discoveredCount = Object.keys(travel.discoveredCities).length
  const attributionBundle = requireAttributionBundle(attributionBundleProp)
  const selectedEntry = selectedCityId
    ? cityNotebookEntry(content, attributionBundle, selectedCityId)
    : null
  const reviewCities = replayProfile
    ? selectReviewCities(replayProfile, travel, content, 3)
    : []

  const closeNotebook = () => {
    setSelectedCityId(null)
    window.requestAnimationFrame(() => notebookTriggerRef.current?.focus())
  }

  const openCity = (cityId: string, trigger: HTMLButtonElement) => {
    notebookTriggerRef.current = trigger
    setSelectedCityId(cityId)
  }

  return <section
    aria-labelledby="collection-title"
    className={styles.screen}
    data-collection-layout="album"
    data-testid="collection-screen"
  >
    <CollectionNavbar onBack={onBack} />
    <StampChapter
      content={content}
      filter={stampFilter}
      onEmptyPlay={discoveredCount === 0 ? onPlay : undefined}
      pageTitle
      pageTitleId="collection-title"
      showPhotos
      travel={travel}
      onFilter={setStampFilter}
      onOpen={openCity}
    />
    {jokerCard ? <CollectionJokerCard
      cities={content.cities.map((city) => ({
        id: city.id,
        name: city.name,
        discovered: Boolean(travel.discoveredCities[city.id]),
      }))}
      onOpenCity={openCity}
      port={jokerCard}
    /> : null}
    <MyRouteChapter
      content={content}
      travelIntent={travelIntent}
      onOpen={openCity}
    />
    {reviewCities.length > 0 ? <ReviewChapter
      content={content}
      reviewCities={reviewCities}
      travel={travel}
      onOpen={openCity}
    /> : null}
    <FetimonChapter fetimons={fetimons} />
    <SecretAndAchievementLists achievements={achievements} secrets={secrets} />
    {backup ? <BackupChapter backup={backup} /> : null}
    {selectedEntry ? <CityNotebook
      entry={selectedEntry}
      guideAction={hasCityGuide(selectedEntry.id) && onOpenCityGuide ? {
        label: `O que fazer em ${selectedEntry.name}`,
        onOpen: () => {
          setSelectedCityId(null)
          onOpenCityGuide(selectedEntry.id)
        },
      } : undefined}
      intent={travelIntent.intents[selectedEntry.id] ?? null}
      stampUnlocked={Boolean(travel.discoveredCities[selectedEntry.id])}
      onIntentChange={(intent) => onTravelIntentChange(selectedEntry.id, intent)}
      onClose={closeNotebook}
    /> : null}
  </section>
}

export function MyRouteChapter({
  content,
  travelIntent,
  onOpen,
}: Readonly<{
  content: ContentManifest
  travelIntent: TravelIntentProgress
  onOpen: (cityId: string, trigger: HTMLButtonElement) => void
}>) {
  const planned = content.cities.filter((city) => travelIntent.intents[city.id] === 'want-to-visit')
  const visited = content.cities.filter((city) => travelIntent.intents[city.id] === 'visited')
  const marked = [...planned, ...visited]

  return <section className={styles.reviewSection} aria-labelledby="collection-my-route-title" data-testid="collection-my-route">
    <div className={styles.sectionHeading}>
      <div>
        <p className={styles.eyebrow}>Planos que nasceram no jogo</p>
        <h2 id="collection-my-route-title">Minha rota</h2>
      </div>
      <strong aria-label={`${marked.length} cidades marcadas na sua rota`}>{marked.length}</strong>
    </div>
    <p className={styles.myRouteSummary}>
      {marked.length > 0
        ? `${planned.length} ${planned.length === 1 ? 'cidade entrou' : 'cidades entraram'} nos seus planos · ${visited.length} ${visited.length === 1 ? 'já conhecida' : 'já conhecidas'}.`
        : 'Marque “Quero conhecer” ou “Já conheço” depois de uma parada para montar sua rota pessoal.'}
    </p>
    {marked.length > 0 ? <ul className={styles.reviewGrid} data-testid="collection-my-route-list">
      {marked.map((city) => {
        const intent = travelIntent.intents[city.id]
        const intentLabel = intent === 'visited' ? 'Já conheço' : 'Quero conhecer'
        const media = currentClueMedia(content, city.id)
        return <li key={city.id} data-route-city={city.id} data-travel-intent={intent}>
          <button
            aria-haspopup="dialog"
            aria-label={`Abrir planejamento de ${city.name}, ${intentLabel}`}
            className={styles.reviewCard}
            onClick={(event) => onOpen(city.id, event.currentTarget)}
            type="button"
          >
            <span className={styles.reviewPhoto}><ResponsiveImage alt="" media={media} sizes="(max-width: 42rem) 78vw, 18rem" /></span>
            <span className={styles.reviewCopy}>
              <strong>{city.name}</strong>
              <small>{city.reasonToVisit}</small>
              <span>{intentLabel} · Abrir planejamento</span>
            </span>
          </button>
        </li>
      })}
    </ul> : null}
  </section>
}

export function CollectionNavbar({ onBack }: Readonly<{ onBack: () => void }>) {
  return <nav className={styles.topbar} aria-label="Navegação da coleção">
    <BrandButton className={styles.brand} label="Voltar" onClick={onBack} />
    <button className={styles.backButton} onClick={onBack} type="button">Voltar</button>
  </nav>
}

export function SecretAndAchievementLists({
  achievements,
  secrets,
}: Readonly<{
  achievements: AchievementProgress
  secrets: SecretsProgress
}>) {
  return <div className={styles.compactPair}>
    <CompactCatalog
      count={secrets.unlockedIds.length}
      items={SECRET_CATALOG.map((item) => ({
        id: item.id,
        found: secrets.unlockedIds.includes(item.id),
        title: item.title,
        description: item.description,
        hiddenLabel: 'Segredo escondido',
      }))}
      lockedSeal="??"
      testId="collection-secret-rail"
      title="Segredos"
      total={SECRET_CATALOG.length}
    />
    <CompactCatalog
      count={achievements.unlockedIds.length}
      items={ACHIEVEMENT_CATALOG.map((item) => ({
        id: item.id,
        found: achievements.unlockedIds.includes(item.id),
        title: item.title,
        description: item.description,
        hiddenLabel: 'Conquista escondida',
      }))}
      lockedSeal="MG"
      testId="collection-achievement-rail"
      title="Conquistas"
      total={ACHIEVEMENT_CATALOG.length}
    />
  </div>
}

function CompactCatalog({
  title,
  count,
  total,
  items,
  testId,
  lockedSeal,
}: Readonly<{
  title: string
  count: number
  total: number
  testId: string
  lockedSeal: '??' | 'MG'
  items: readonly {
    id: string
    found: boolean
    title: string
    description: string
    hiddenLabel: string
  }[]
}>) {
  return <section className={styles.compactSection} aria-labelledby={`${testId}-title`}>
    <div className={styles.sectionHeading}>
      <div>
        <p className={styles.eyebrow}>{title === 'Segredos' ? 'Descobertas ocultas' : 'Rotas especiais'}</p>
        <h2 id={`${testId}-title`}>{title}</h2>
      </div>
      <strong aria-label={`${count} de ${total}`}>{count}/{total}</strong>
    </div>
    <ul className={styles.markGrid} data-testid={testId}>
      {items.map((item, index) => (
        <li
          className={item.found ? styles.markFound : styles.markLocked}
          data-found={item.found ? 'true' : 'false'}
          key={item.id}
        >
          <span className={styles.stampIndex}>{String(index + 1).padStart(2, '0')}</span>
          <span aria-hidden="true" className={`${styles.stampSeal} ${styles.markSeal}`}>{item.found ? 'OK' : lockedSeal}</span>
          <strong className={styles.stampName}>{item.found ? item.title : item.hiddenLabel}</strong>
          <small className={styles.stampMeta}>{item.found ? item.description : 'Continue explorando'}</small>
        </li>
      ))}
    </ul>
  </section>
}

export function FetimonChapter({ fetimons }: Readonly<{ fetimons: FetimonCollectionProgress }>) {
  const foundCount = fetimons.foundIds.length
  return <section className={styles.fetimonSection} aria-labelledby="fetimon-collection-title">
    <div className={styles.sectionHeading}>
      <div>
        <p className={styles.eyebrow}>Coleção FETIN</p>
        <h2 id="fetimon-collection-title">Fetimons encontrados</h2>
      </div>
      <strong aria-label={`${foundCount} de ${FETIMONS.length} Fetimons encontrados`}>{foundCount}/{FETIMONS.length}</strong>
    </div>
    <div className={styles.fetimonGrid} data-testid="collection-fetimon-rail" role="region" tabIndex={0}>
      {FETIMONS.map((fetimon, index) => {
        const found = fetimons.foundIds.includes(fetimon.id)
        return <article
          className={found ? styles.fetimonFound : styles.fetimonLocked}
          data-fetimon-card={fetimon.id}
          data-found={found ? 'true' : 'false'}
          key={fetimon.id}
        >
          <span className={styles.cardIndex}>{String(index + 1).padStart(2, '0')}</span>
          <div className={styles.fetimonArt}>
            {found
              ? <img alt={fetimon.accessibleDescription} draggable={false} src={fetimon.assetSrc} />
              : <span
                aria-hidden="true"
                className={styles.fetimonPlaceholder}
                data-testid={`fetimon-placeholder-${fetimon.id}`}
              >?</span>}
          </div>
          <div>
            <span>{found ? 'Encontrado' : 'Ainda escondido'}</span>
            <h3>{found ? fetimon.name : 'Fetimon não encontrado'}</h3>
          </div>
        </article>
      })}
    </div>
  </section>
}

/** Compact learning rail: only discovered cities with recorded mistakes appear. */
export function ReviewChapter({
  content,
  reviewCities,
  travel,
  onOpen,
}: Readonly<{
  content: ContentManifest
  reviewCities: readonly ReviewCity[]
  travel: TravelProgress
  onOpen: (cityId: string, trigger: HTMLButtonElement) => void
}>) {
  const visibleReviewCities = reviewCities.slice(0, 3)
  if (visibleReviewCities.length === 0) return null

  return <section className={styles.reviewSection} aria-labelledby="collection-review-title" data-testid="collection-review-cities">
    <div className={styles.sectionHeading}>
      <div>
        <p className={styles.eyebrow}>Aprenda com suas rotas</p>
        <h2 id="collection-review-title">Cidades para revisar</h2>
      </div>
      <span className={styles.reviewCount}>{visibleReviewCities.length}</span>
    </div>
    <ul className={styles.reviewGrid}>
      {visibleReviewCities.map((reviewCity) => {
        const discovered = Boolean(travel.discoveredCities[reviewCity.id])
        const media = discovered ? currentClueMedia(content, reviewCity.id) : null
        return <li key={reviewCity.id} data-review-city={reviewCity.id}>
          <button
            aria-haspopup="dialog"
            aria-label={`Abrir caderno de ${reviewCity.name}`}
            className={styles.reviewCard}
            onClick={(event) => onOpen(reviewCity.id, event.currentTarget)}
            type="button"
          >
            {media ? <span className={styles.reviewPhoto} data-testid={`review-photo-${reviewCity.id}`}>
              <ResponsiveImage alt="" media={media} sizes="(max-width: 42rem) 78vw, 18rem" />
            </span> : null}
            <span className={styles.reviewCopy}>
              <strong>{reviewCity.name}</strong>
              <small>{reviewCity.stats.missed} {reviewCity.stats.missed === 1 ? 'erro' : 'erros'} em {reviewCity.stats.seen} {reviewCity.stats.seen === 1 ? 'passagem' : 'passagens'}</small>
              <span>Abrir caderno</span>
            </span>
          </button>
        </li>
      })}
    </ul>
  </section>
}

export function StampChapter({
  content,
  travel,
  filter,
  showPhotos,
  pageTitle = false,
  pageTitleId,
  onEmptyPlay,
  onFilter,
  onOpen,
}: Readonly<{
  content: ContentManifest
  travel: TravelProgress
  filter: StampFilter
  showPhotos: boolean
  pageTitle?: boolean
  pageTitleId: string
  onEmptyPlay?: () => void
  onFilter: (filter: StampFilter) => void
  onOpen: (cityId: string, trigger: HTMLButtonElement) => void
}>) {
  const [search, setSearch] = useState('')
  const discoveredCount = Object.keys(travel.discoveredCities).length
  const normalizedSearch = normalizeCitySearch(search)
  const visible = content.cities.filter((city) => {
    const found = Boolean(travel.discoveredCities[city.id])
    if (filter === 'descobertas') return found
    if (filter === 'bloqueadas') return !found
    return true
  }).filter((city) => {
    if (!normalizedSearch) return true
    const discoveredName = travel.discoveredCities[city.id]
    if (!discoveredName) return false
    return normalizeCitySearch(discoveredName).includes(normalizedSearch)
  })
  const headingId = pageTitle ? pageTitleId : 'passport-collection-title'

  return <section className={styles.passportSection} aria-labelledby={headingId}>
    <div className={styles.sectionHeading}>
      <div>
        <p className={styles.eyebrow}>Passaporte MG</p>
        {pageTitle
          ? <h1 id={headingId}>Cidades descobertas</h1>
          : <h2 id={headingId}>Cidades descobertas</h2>}
      </div>
    </div>
    <div className={styles.passportTools} data-testid="collection-passport-tools">
      <span className={styles.passportToolsLabel}>Carimbos</span>
      <div className={styles.stampFilter} role="group" aria-label="Filtrar carimbos do Passaporte" data-testid="collection-stamp-filter">
        {STAMP_FILTERS.map((item) => (
          <button
            aria-pressed={filter === item.id}
            data-testid={`stamp-filter-${item.id}`}
            key={item.id}
            onClick={() => onFilter(item.id)}
            type="button"
          >{item.label}</button>
        ))}
      </div>
      <strong
        aria-label={`${discoveredCount} de ${content.cities.length} cidades descobertas`}
        className={styles.passportCount}
      >{discoveredCount}/{content.cities.length}</strong>
    </div>
    <div className={styles.stampSearch} data-testid="collection-stamp-search">
      <label htmlFor="collection-stamp-search-input">Buscar cidade descoberta</label>
      <div className={styles.stampSearchField}>
        <input
          aria-label="Buscar cidade descoberta"
          id="collection-stamp-search-input"
          onChange={(event) => setSearch(event.currentTarget.value)}
          placeholder="Digite o nome da cidade"
          type="search"
          value={search}
        />
        {search ? <button
          aria-label="Limpar busca de cidade"
          className={styles.stampSearchClear}
          onClick={() => setSearch('')}
          type="button"
        >Limpar</button> : null}
      </div>
    </div>
    {onEmptyPlay ? <CollectionCallToAction onPlay={onEmptyPlay} /> : null}
    <ol
      aria-label="Carimbos do Passaporte MG"
      className={styles.stampGrid}
      data-photos={showPhotos ? 'true' : 'false'}
      data-testid="collection-passport-rail"
      tabIndex={0}
    >
      {visible.map((city) => {
        const index = content.cities.findIndex((item) => item.id === city.id)
        const discoveredName = travel.discoveredCities[city.id]
        const found = Boolean(discoveredName)
        const displayName = found ? (discoveredName ?? city.name) : 'Cidade não descoberta'
        const sealLabel = found ? passportSealLabel(city.id, city.name) : 'MG'
        const media = found && showPhotos ? currentClueMedia(content, city.id) : null
        return <li
          className={found ? styles.stampFound : styles.stampLocked}
          data-city-card={city.id}
          data-found={found ? 'true' : 'false'}
          key={city.id}
        >
          <button
            aria-disabled={found ? undefined : 'true'}
            aria-haspopup={found ? 'dialog' : undefined}
            aria-label={found ? `Abrir caderno de ${city.name}` : `Cidade ${index + 1} não descoberta, caderno bloqueado`}
            onClick={(event) => {
              if (!found) return
              onOpen(city.id, event.currentTarget)
            }}
            type="button"
          >
            {media ? <span className={styles.stampPhoto} data-testid={`stamp-photo-${city.id}`}>
              <ResponsiveImage alt="" media={media} sizes="(max-width: 42rem) 46vw, 16vw" />
            </span> : null}
            <span className={styles.stampIndex}>{String(index + 1).padStart(2, '0')}</span>
            <span aria-hidden="true" className={styles.stampSeal} data-seal-label={sealLabel}>{sealLabel}</span>
            <strong className={styles.stampName}>{displayName}</strong>
            <small className={styles.stampMeta}>{found ? 'Abrir caderno' : 'Continue explorando'}</small>
          </button>
        </li>
      })}
    </ol>
    {visible.length === 0 ? (
      <p className={styles.stampEmpty} data-testid="collection-stamp-empty">
        {normalizedSearch
          ? 'Nenhuma cidade descoberta corresponde à busca.'
          : filter === 'descobertas'
          ? 'Nenhum carimbo conquistado ainda — jogue para descobrir.'
          : 'Nada bloqueado: você já conhece todas as cidades.'}
      </p>
    ) : null}
  </section>
}

function normalizeCitySearch(value: string): string {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR').trim()
}

export function BackupChapter({ backup }: Readonly<{ backup: CollectionBackupPort }>) {
  const [pending, setPending] = useState<{ file: File; summary: BackupSummary } | null>(null)
  const [backupStatus, setBackupStatus] = useState<Readonly<{ ok: boolean; message: string }> | null>(null)
  const [checking, setChecking] = useState(false)
  const [restoring, setRestoring] = useState(false)
  const restoreInputRef = useRef<HTMLInputElement>(null)
  const requestRef = useRef(0)
  const restoringRef = useRef(false)
  useEffect(() => () => { requestRef.current += 1 }, [])

  const cancel = () => {
    requestRef.current += 1
    setPending(null)
    setChecking(false)
    setBackupStatus(null)
  }
  const chooseFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0] ?? null
    event.currentTarget.value = ''
    if (restoringRef.current) return
    const request = ++requestRef.current
    setPending(null)
    setBackupStatus(null)
    setChecking(Boolean(file))
    if (!file) return
    try {
      const result = await inspectBackupFile(file)
      if (request !== requestRef.current) return
      if (result.ok) setPending({ file, summary: result.summary })
      else setBackupStatus({ ok: false, message: result.error })
    } catch {
      if (request === requestRef.current) setBackupStatus({ ok: false, message: 'Não foi possível ler a cópia selecionada.' })
    } finally {
      if (request === requestRef.current) setChecking(false)
    }
  }
  const apply = async () => {
    if (!pending || restoringRef.current) return
    restoringRef.current = true
    setRestoring(true)
    const request = requestRef.current
    try {
      const result = await backup.onRestoreFile(pending.file)
      if (request !== requestRef.current) return
      setPending(null)
      setBackupStatus(result.ok
        ? { ok: true, message: `Cópia aplicada · ${result.restoredKeys} entradas de progresso restauradas.` }
        : { ok: false, message: result.error ?? 'Não foi possível aplicar a cópia.' })
    } catch {
      if (request === requestRef.current) setBackupStatus({ ok: false, message: 'Não foi possível aplicar a cópia. Tente novamente.' })
    } finally {
      restoringRef.current = false
      if (request === requestRef.current) setRestoring(false)
    }
  }
  const exportCopy = () => {
    try {
      setBackupStatus(backup.onExport()
        ? { ok: true, message: 'Download iniciado. Guarde o arquivo de cópia.' }
        : { ok: false, message: 'Não foi possível baixar a cópia. Tente novamente.' })
    } catch {
      setBackupStatus({ ok: false, message: 'Não foi possível baixar a cópia. Tente novamente.' })
    }
  }
  return <details className={styles.dataSection} data-testid="collection-backup-panel">
    <summary data-testid="collection-backup-toggle">
      <h2 id="collection-data-title">Seus dados</h2>
      <span className={styles.dataSummaryAction}>
        {backup.reminderDue ? <strong className={styles.backupReminder} data-testid="collection-backup-reminder">Cópia recomendada</strong> : null}
        <span aria-hidden="true">Gerenciar</span>
        <span aria-hidden="true">⌄</span>
      </span>
    </summary>
    <div className={styles.dataBody}>
      <p className={styles.dataHint}>
        O progresso vive só neste navegador. Baixe uma cópia para guardar ou levar
        para outro aparelho; restaurar substitui o progresso atual.
      </p>
      <div className={styles.dataActions}>
        <button data-testid="collection-backup-export" onClick={exportCopy} disabled={restoring} type="button">Baixar cópia (.json)</button>
        <button data-testid="collection-backup-restore" onClick={() => restoreInputRef.current?.click()} disabled={restoring} type="button">Restaurar cópia…</button>
        <input
          accept="application/json,.json"
          aria-hidden="true"
          hidden
          onChange={chooseFile}
          disabled={restoring}
          ref={restoreInputRef}
          tabIndex={-1}
          type="file"
        />
      </div>
      {checking ? <p role="status">Verificando a cópia…</p> : null}
      {pending ? <div className={styles.dataConfirm}>
        <p>Aplicar <strong>{pending.file.name}</strong>? O progresso atual deste navegador será substituído.</p>
        <dl aria-label="Resumo da cópia">
          <div><dt>Exportada em</dt><dd>{new Date(pending.summary.exportedAt).toLocaleString('pt-BR')}</dd></div>
          <div><dt>Partidas jogadas</dt><dd>{pending.summary.matches}</dd></div>
          <div><dt>Cidades descobertas</dt><dd>{pending.summary.discoveredCities}</dd></div>
        </dl>
        <button data-testid="collection-backup-confirm" onClick={apply} disabled={restoring} type="button">{restoring ? 'Aplicando…' : 'Aplicar cópia'}</button>
        <button onClick={cancel} disabled={restoring} type="button">Cancelar</button>
      </div> : null}
      {backupStatus ? <p className={backupStatus.ok ? styles.dataStatusOk : styles.dataStatusError} role="status">{backupStatus.message}</p> : null}
    </div>
  </details>
}

export function CollectionCallToAction({ onPlay }: Readonly<{ onPlay: () => void }>) {
  return <aside className={styles.callToAction} data-testid="collection-empty-cta">
    <div>
      <p className={styles.eyebrow}>Primeira descoberta</p>
      <h2>Sua coleção começa em uma fotografia.</h2>
    </div>
    <button onClick={onPlay} type="button">Jogar para descobrir</button>
  </aside>
}

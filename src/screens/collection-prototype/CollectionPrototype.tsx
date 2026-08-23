/**
 * DEV-only Collection directions. Official Collection.tsx stays untouched.
 * ?screen=collection&prototype=page&variant=album|destaque|ritmos&state=em-rota|vazio|avancado|real
 */
import { useRef, useState, type ChangeEvent } from 'react'
import { BrandNavbarMark } from '../../brand/Brand'
import { FETIMONS } from '../../collectibles/catalog'
import { currentClueMedia } from '../../content/asset-loader'
import { cityNotebookEntry } from '../../content/city-notebook'
import attributionBundleJson from '../../content/generated/attributions.json'
import { attributionBundleSchema, type ContentManifest } from '../../content/schema'
import {
  ACHIEVEMENT_CATALOG,
  type AchievementProgress,
} from '../../persistence/achievements'
import type { FetimonCollectionProgress } from '../../persistence/fetimon-collection'
import { SECRET_CATALOG, type SecretsProgress } from '../../persistence/secrets'
import type { TravelProgress } from '../../persistence/travel-stamp'
import type { CollectionBackupPort } from '../Collection'
import { CityNotebook } from '../CityNotebook'
import { PrototypeCompare } from '../dev-prototype/PrototypeCompare'
import { passportSealLabel } from '../passport-seal'
import { ResponsiveImage } from '../ResponsiveImage'
import styles from './CollectionPrototype.module.css'
import {
  COLLECTION_STATE_LABELS,
  COLLECTION_STATES,
  COLLECTION_VARIANT_LABELS,
  COLLECTION_VARIANTS,
  collectionPrototypeHref,
  previewCollection,
  type CollectionPreview,
  type CollectionPrototypeRoute,
  type CollectionPrototypeState,
  type CollectionPrototypeVariant,
} from './collection-prototype-model'

const attributionBundle = attributionBundleSchema.parse(attributionBundleJson)

type StampFilter = 'todas' | 'descobertas' | 'bloqueadas'

const STAMP_FILTERS: readonly { id: StampFilter; label: string }[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'descobertas', label: 'Descobertas' },
  { id: 'bloqueadas', label: 'Bloqueadas' },
]

export function CollectionPrototype({
  prototype,
  content,
  fetimons,
  travel,
  achievements,
  secrets,
  backup,
  onBack,
  onPlay,
}: Readonly<{
  prototype: CollectionPrototypeRoute
  content: ContentManifest
  fetimons: FetimonCollectionProgress
  travel: TravelProgress
  achievements: AchievementProgress
  secrets: SecretsProgress
  backup?: CollectionBackupPort
  onBack: () => void
  onPlay: () => void
}>) {
  const preview = previewCollection(content, prototype.state, { travel, fetimons, achievements, secrets })
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null)
  const [stampFilter, setStampFilter] = useState<StampFilter>('todas')
  const [pendingRestoreFile, setPendingRestoreFile] = useState<File | null>(null)
  const [backupStatus, setBackupStatus] = useState<Readonly<{ ok: boolean; message: string }> | null>(null)
  const notebookTriggerRef = useRef<HTMLButtonElement>(null)
  const restoreInputRef = useRef<HTMLInputElement>(null)

  const foundCount = preview.fetimons.foundIds.length
  const discoveredCount = Object.keys(preview.travel.discoveredCities).length
  const achievementCount = preview.achievements.unlockedIds.length
  const secretCount = preview.secrets.unlockedIds.length
  const featuredCity = [...content.cities].reverse().find((city) => preview.travel.discoveredCities[city.id]) ?? null
  const selectedEntry = selectedCityId
    ? cityNotebookEntry(content, attributionBundle, selectedCityId)
    : null
  const showBackup = prototype.state === 'real' && backup

  const closeNotebook = () => {
    setSelectedCityId(null)
    window.requestAnimationFrame(() => notebookTriggerRef.current?.focus())
  }

  const openCity = (cityId: string, trigger: HTMLButtonElement) => {
    notebookTriggerRef.current = trigger
    setSelectedCityId(cityId)
  }

  const handleRestoreFileChosen = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0] ?? null
    event.currentTarget.value = ''
    setBackupStatus(null)
    setPendingRestoreFile(file)
  }

  const applyRestoreCopy = async () => {
    if (!backup || !pendingRestoreFile) return
    const result = await backup.onRestoreFile(pendingRestoreFile)
    setPendingRestoreFile(null)
    setBackupStatus(result.ok
      ? { ok: true, message: `Cópia aplicada · ${result.restoredKeys} entradas de progresso restauradas.` }
      : { ok: false, message: result.error ?? 'Não foi possível aplicar a cópia.' })
  }

  return <section
    aria-labelledby="collection-prototype-title"
    className={styles.screen}
    data-prototype-state={prototype.state}
    data-prototype-variant={prototype.variant}
    data-testid="collection-prototype"
  >
    <nav className={styles.topbar} aria-label="Navegação da coleção">
      <button className={styles.brand} onClick={onBack} aria-label="Voltar"><BrandNavbarMark /></button>
      <button className={styles.backButton} onClick={onBack} type="button">Voltar</button>
    </nav>

    <PrototypeCompare
      currentId={prototype.variant}
      currentState={prototype.state}
      family="Coleção"
      states={COLLECTION_STATES.map((state) => ({
        id: state,
        label: COLLECTION_STATE_LABELS[state],
        href: collectionPrototypeHref(prototype.variant, state),
      }))}
      variants={COLLECTION_VARIANTS.map((variant) => ({
        id: variant,
        label: COLLECTION_VARIANT_LABELS[variant],
        href: collectionPrototypeHref(variant, prototype.state),
      }))}
    />

    {prototype.variant === 'destaque' ? <FeaturedHero
      cityId={featuredCity?.id ?? null}
      cityName={featuredCity ? preview.travel.discoveredCities[featuredCity.id] ?? featuredCity.name : null}
      content={content}
      discoveredCount={discoveredCount}
      total={content.cities.length}
      onOpen={(trigger) => featuredCity && openCity(featuredCity.id, trigger)}
      onPlay={onPlay}
    /> : null}

    {prototype.variant === 'ritmos' ? <header className={styles.hero}>
      <p className={styles.eyebrow}>Passaporte MG</p>
      <h1 id="collection-prototype-title">Sua coleção.</h1>
      <p>Segredos e conquistas em lista curta; Fetimons e carimbos no tamanho cheio.</p>
    </header> : null}

    {prototype.variant === 'ritmos' ? <>
      <SecretAndAchievementLists
        achievementCount={achievementCount}
        preview={preview}
        secretCount={secretCount}
      />
      <FetimonChapter fetimons={preview.fetimons} foundCount={foundCount} />
      <StampChapter
        content={content}
        discoveredCount={discoveredCount}
        filter={stampFilter}
        showPhotos={false}
        travel={preview.travel}
        onFilter={setStampFilter}
        onOpen={openCity}
      />
    </> : <>
      <StampChapter
        content={content}
        discoveredCount={discoveredCount}
        filter={stampFilter}
        pageTitle={prototype.variant === 'album'}
        showPhotos
        travel={preview.travel}
        onFilter={setStampFilter}
        onOpen={openCity}
      />
      <FetimonChapter fetimons={preview.fetimons} foundCount={foundCount} />
      {prototype.variant === 'album' ? <SecretAndAchievementLists
        achievementCount={achievementCount}
        preview={preview}
        secretCount={secretCount}
      /> : null}
    </>}

    {showBackup ? <BackupChapter
      backup={backup}
      backupStatus={backupStatus}
      pendingRestoreFile={pendingRestoreFile}
      restoreInputRef={restoreInputRef}
      onApply={applyRestoreCopy}
      onCancel={() => { setPendingRestoreFile(null); setBackupStatus(null) }}
      onChooseFile={handleRestoreFileChosen}
    /> : null}

    {discoveredCount === 0 ? <footer className={styles.callToAction}>
      <div>
        <p className={styles.eyebrow}>Primeira descoberta</p>
        <h2>Sua coleção começa em uma fotografia.</h2>
      </div>
      <button onClick={onPlay} type="button">Jogar para descobrir</button>
    </footer> : null}

    {selectedEntry ? <CityNotebook entry={selectedEntry} onClose={closeNotebook} /> : null}
  </section>
}

function FeaturedHero({
  cityId,
  cityName,
  content,
  discoveredCount,
  total,
  onOpen,
  onPlay,
}: Readonly<{
  cityId: string | null
  cityName: string | null
  content: ContentManifest
  discoveredCount: number
  total: number
  onOpen: (trigger: HTMLButtonElement) => void
  onPlay: () => void
}>) {
  if (!cityId || !cityName) {
    return <header className={styles.hero}>
      <p className={styles.eyebrow}>Passaporte MG</p>
      <h1 id="collection-prototype-title">Ainda sem carimbo.</h1>
      <p>A primeira cidade descoberta vira o cartaz desta página.</p>
      <button className={styles.heroPlay} onClick={onPlay} type="button">Jogar agora</button>
    </header>
  }

  const media = currentClueMedia(content, cityId)
  return <header className={styles.feature} data-testid="collection-prototype-feature">
    <div className={styles.featureCopy}>
      <p className={styles.eyebrow}>Última cidade no passaporte</p>
      <h1 id="collection-prototype-title">{cityName}</h1>
      <p>{discoveredCount} de {total} carimbos. O índice abaixo guarda as cinquenta posições, inclusive as bloqueadas.</p>
      <button
        onClick={(event) => onOpen(event.currentTarget)}
        type="button"
      >Abrir caderno</button>
    </div>
    <div className={styles.featurePhoto}>
      <ResponsiveImage alt="" media={media} sizes="(max-width: 50rem) 100vw, 42vw" />
    </div>
  </header>
}

function SecretAndAchievementLists({
  preview,
  secretCount,
  achievementCount,
}: Readonly<{
  preview: CollectionPreview
  secretCount: number
  achievementCount: number
}>) {
  return <div className={styles.compactPair}>
    <CompactCatalog
      count={secretCount}
      items={SECRET_CATALOG.map((item) => ({
        id: item.id,
        found: preview.secrets.unlockedIds.includes(item.id),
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
      count={achievementCount}
      items={ACHIEVEMENT_CATALOG.map((item) => ({
        id: item.id,
        found: preview.achievements.unlockedIds.includes(item.id),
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
      <strong>{count}/{total}</strong>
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

function FetimonChapter({
  fetimons,
  foundCount,
}: Readonly<{
  fetimons: FetimonCollectionProgress
  foundCount: number
}>) {
  return <section className={styles.fetimonSection} aria-labelledby="fetimon-prototype-title">
    <div className={styles.sectionHeading}>
      <div>
        <p className={styles.eyebrow}>Coleção FETIN</p>
        <h2 id="fetimon-prototype-title">Fetimons encontrados</h2>
      </div>
      <strong>{foundCount}/{FETIMONS.length}</strong>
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
              : <span aria-hidden="true" className={styles.fetimonPlaceholder}>?</span>}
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

function StampChapter({
  content,
  travel,
  discoveredCount,
  filter,
  showPhotos,
  pageTitle = false,
  onFilter,
  onOpen,
}: Readonly<{
  content: ContentManifest
  travel: TravelProgress
  discoveredCount: number
  filter: StampFilter
  showPhotos: boolean
  pageTitle?: boolean
  onFilter: (filter: StampFilter) => void
  onOpen: (cityId: string, trigger: HTMLButtonElement) => void
}>) {
  const visible = content.cities.filter((city) => {
    const found = Boolean(travel.discoveredCities[city.id])
    if (filter === 'descobertas') return found
    if (filter === 'bloqueadas') return !found
    return true
  })
  const headingId = pageTitle ? 'collection-prototype-title' : 'passport-prototype-title'

  return <section className={styles.passportSection} aria-labelledby={headingId}>
    <div className={styles.sectionHeading}>
      <div>
        <p className={styles.eyebrow}>Passaporte MG</p>
        {pageTitle
          ? <h1 id={headingId}>Cidades descobertas</h1>
          : <h2 id={headingId}>Cidades descobertas</h2>}
      </div>
      <strong>{discoveredCount}/{content.cities.length}</strong>
    </div>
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
            <span aria-hidden="true" className={styles.stampSeal}>{sealLabel}</span>
            <strong className={styles.stampName}>{displayName}</strong>
            <small className={styles.stampMeta}>{found ? 'Carimbo conquistado' : 'Continue explorando'}</small>
          </button>
        </li>
      })}
    </ol>
    {filter !== 'todas' && visible.length === 0 ? (
      <p className={styles.stampEmpty} data-testid="collection-stamp-empty">
        {filter === 'descobertas'
          ? 'Nenhum carimbo conquistado ainda — jogue para descobrir.'
          : 'Nada bloqueado: você já conhece todas as cidades.'}
      </p>
    ) : null}
  </section>
}

function BackupChapter({
  backup,
  backupStatus,
  pendingRestoreFile,
  restoreInputRef,
  onChooseFile,
  onApply,
  onCancel,
}: Readonly<{
  backup: CollectionBackupPort
  backupStatus: Readonly<{ ok: boolean; message: string }> | null
  pendingRestoreFile: File | null
  restoreInputRef: { current: HTMLInputElement | null }
  onChooseFile: (event: ChangeEvent<HTMLInputElement>) => void
  onApply: () => void
  onCancel: () => void
}>) {
  return <section className={styles.dataSection} aria-labelledby="collection-data-title">
    <div className={styles.sectionHeading}>
      <h2 id="collection-data-title">Seus dados</h2>
    </div>
    <p className={styles.dataHint}>
      O progresso vive só neste navegador. Baixe uma cópia para guardar ou levar
      para outro aparelho; restaurar substitui o progresso atual.
    </p>
    <div className={styles.dataActions}>
      <button data-testid="collection-backup-export" onClick={backup.onExport} type="button">Baixar cópia (.json)</button>
      <button data-testid="collection-backup-restore" onClick={() => restoreInputRef.current?.click()} type="button">Restaurar cópia…</button>
      <input
        accept="application/json,.json"
        aria-hidden="true"
        hidden
        onChange={onChooseFile}
        ref={restoreInputRef}
        tabIndex={-1}
        type="file"
      />
    </div>
    {pendingRestoreFile ? <div className={styles.dataConfirm}>
      <p>Aplicar <strong>{pendingRestoreFile.name}</strong>? O progresso atual deste navegador será substituído.</p>
      <button data-testid="collection-backup-confirm" onClick={onApply} type="button">Aplicar cópia</button>
      <button onClick={onCancel} type="button">Cancelar</button>
    </div> : null}
    {backupStatus ? <p className={backupStatus.ok ? styles.dataStatusOk : styles.dataStatusError} role="status">{backupStatus.message}</p> : null}
  </section>
}

export type { CollectionPrototypeRoute, CollectionPrototypeState, CollectionPrototypeVariant }

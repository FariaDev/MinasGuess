import { useRef, useState, type ChangeEvent } from 'react'
import { BrandNavbarMark } from '../brand/Brand'
import { FETIMONS } from '../collectibles/catalog'
import { cityNotebookEntry } from '../content/city-notebook'
import attributionBundleJson from '../content/generated/attributions.json'
import { attributionBundleSchema, type ContentManifest } from '../content/schema'
import type { BackupImportResult } from '../persistence/backup'
import {
  ACHIEVEMENT_CATALOG,
  type AchievementProgress,
} from '../persistence/achievements'
import type { FetimonCollectionProgress } from '../persistence/fetimon-collection'
import {
  SECRET_CATALOG,
  type SecretsProgress,
} from '../persistence/secrets'
import type { TravelProgress } from '../persistence/travel-stamp'
import { CityNotebook } from './CityNotebook'
import styles from './Collection.module.css'
import { passportSealLabel } from './passport-seal'

const attributionBundle = attributionBundleSchema.parse(attributionBundleJson)

export type CollectionBackupPort = Readonly<{
  onExport: () => void
  onRestoreFile: (file: File) => Promise<BackupImportResult>
}>

type StampFilter = 'todas' | 'descobertas' | 'bloqueadas'

const STAMP_FILTERS: readonly { id: StampFilter; label: string }[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'descobertas', label: 'Descobertas' },
  { id: 'bloqueadas', label: 'Bloqueadas' },
]

export function Collection({ content, fetimons, travel, achievements, secrets, backup, onBack, onPlay }: Readonly<{
  content: ContentManifest
  fetimons: FetimonCollectionProgress
  travel: TravelProgress
  achievements: AchievementProgress
  secrets: SecretsProgress
  backup?: CollectionBackupPort
  onBack: () => void
  onPlay: () => void
}>) {
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null)
  const [stampFilter, setStampFilter] = useState<StampFilter>('todas')
  const [pendingRestoreFile, setPendingRestoreFile] = useState<File | null>(null)
  const [backupStatus, setBackupStatus] = useState<Readonly<{ ok: boolean; message: string }> | null>(null)
  const notebookTriggerRef = useRef<HTMLButtonElement>(null)
  const restoreInputRef = useRef<HTMLInputElement>(null)
  const foundCount = fetimons.foundIds.length
  const discoveredCount = Object.keys(travel.discoveredCities).length
  const achievementCount = achievements.unlockedIds.length
  const secretCount = secrets.unlockedIds.length
  const noProgress = foundCount === 0 && discoveredCount === 0 && achievementCount === 0 && secretCount === 0
  const selectedEntry = selectedCityId
    ? cityNotebookEntry(content, attributionBundle, selectedCityId)
    : null

  const closeNotebook = () => {
    setSelectedCityId(null)
    window.requestAnimationFrame(() => notebookTriggerRef.current?.focus())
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

  const cancelRestoreCopy = () => {
    setPendingRestoreFile(null)
    setBackupStatus(null)
  }

  return <section className={styles.screen} aria-labelledby="collection-title" data-testid="collection-screen">
    <nav className={styles.topbar} aria-label="Navegação da coleção">
      <button className={styles.brand} onClick={onBack} aria-label="Voltar"><BrandNavbarMark /></button>
      <button className={styles.backButton} onClick={onBack}>Voltar</button>
    </nav>

    <header className={styles.hero}>
      <p className={styles.eyebrow}>Descobertas deste navegador</p>
      <h1 id="collection-title">Sua coleção.</h1>
      <p>Fetimons, carimbos, conquistas e segredos deste aparelho.</p>
    </header>

    <section className={styles.achievementSection} aria-labelledby="secret-collection-title">
      <div className={styles.sectionHeading}>
        <div>
          <p className={styles.eyebrow}>Descobertas ocultas</p>
          <h2 id="secret-collection-title">Segredos</h2>
        </div>
        <strong aria-label={`${secretCount} de ${SECRET_CATALOG.length} segredos`}>{secretCount}/{SECRET_CATALOG.length}</strong>
      </div>
      <ul
        aria-label="Segredos da coleção"
        className={styles.achievementGrid}
        data-testid="collection-secret-rail"
        tabIndex={0}
      >
        {SECRET_CATALOG.map((secret, index) => {
          const unlocked = secrets.unlockedIds.includes(secret.id)
          return <li
            className={unlocked ? styles.achievementFound : styles.achievementLocked}
            data-secret-card={secret.id}
            data-found={unlocked ? 'true' : 'false'}
            key={secret.id}
          >
            <span className={styles.achievementIndex}>{String(index + 1).padStart(2, '0')}</span>
            <span className={styles.achievementSeal} aria-hidden="true">{unlocked ? 'OK' : '??'}</span>
            <strong className={styles.achievementName}>{unlocked ? secret.title : 'Segredo escondido'}</strong>
            <small className={styles.achievementMeta}>{unlocked ? secret.description : 'Continue explorando'}</small>
          </li>
        })}
      </ul>
    </section>

    <section className={styles.achievementSection} aria-labelledby="achievement-collection-title">
      <div className={styles.sectionHeading}>
        <div>
          <p className={styles.eyebrow}>Rotas especiais</p>
          <h2 id="achievement-collection-title">Conquistas</h2>
        </div>
        <strong aria-label={`${achievementCount} de ${ACHIEVEMENT_CATALOG.length} conquistas`}>{achievementCount}/{ACHIEVEMENT_CATALOG.length}</strong>
      </div>
      <ul
        aria-label="Conquistas da coleção"
        className={styles.achievementGrid}
        data-testid="collection-achievement-rail"
        tabIndex={0}
      >
        {ACHIEVEMENT_CATALOG.map((achievement, index) => {
          const unlocked = achievements.unlockedIds.includes(achievement.id)
          return <li
            className={unlocked ? styles.achievementFound : styles.achievementLocked}
            data-achievement-card={achievement.id}
            data-found={unlocked ? 'true' : 'false'}
            key={achievement.id}
          >
            <span className={styles.achievementIndex}>{String(index + 1).padStart(2, '0')}</span>
            <span className={styles.achievementSeal} aria-hidden="true">{unlocked ? 'OK' : 'MG'}</span>
            <strong className={styles.achievementName}>{unlocked ? achievement.title : 'Conquista escondida'}</strong>
            <small className={styles.achievementMeta}>{unlocked ? achievement.description : 'Continue explorando'}</small>
          </li>
        })}
      </ul>
    </section>

    <section className={styles.fetimonSection} aria-labelledby="fetimon-collection-title">
      <div className={styles.sectionHeading}>
        <div>
          <p className={styles.eyebrow}>Coleção FETIN</p>
          <h2 id="fetimon-collection-title">Fetimons encontrados</h2>
        </div>
        <strong aria-label={`${foundCount} de ${FETIMONS.length} Fetimons encontrados`}>{foundCount}/{FETIMONS.length}</strong>
      </div>
      <div
        aria-label="Fetimons da coleção"
        className={styles.fetimonGrid}
        data-testid="collection-fetimon-rail"
        role="region"
        tabIndex={0}
      >
        {FETIMONS.map((fetimon, index) => {
          const found = fetimons.foundIds.includes(fetimon.id)
          return <article
            className={`${styles.fetimonCard} ${found ? styles.fetimonFound : styles.fetimonLocked}`}
            data-found={found ? 'true' : 'false'}
            data-fetimon-card={fetimon.id}
            key={fetimon.id}
            tabIndex={0}
          >
            <span className={styles.cardIndex}>{String(index + 1).padStart(2, '0')}</span>
            <div className={styles.fetimonArt}>
              {found ? <img
                alt={fetimon.accessibleDescription}
                draggable={false}
                src={fetimon.assetSrc}
              /> : <span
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

    <section className={styles.passportSection} aria-labelledby="passport-collection-title">
      <div className={styles.sectionHeading}>
        <div>
          <p className={styles.eyebrow}>Passaporte MG</p>
          <h2 id="passport-collection-title">Cidades descobertas</h2>
        </div>
        <strong aria-label={`${discoveredCount} de ${content.cities.length} cidades descobertas`}>{discoveredCount}/{content.cities.length}</strong>
      </div>
      <div className={styles.stampFilter} role="group" aria-label="Filtrar carimbos do Passaporte" data-testid="collection-stamp-filter">
        {STAMP_FILTERS.map((filter) => (
          <button
            aria-pressed={stampFilter === filter.id}
            data-testid={`stamp-filter-${filter.id}`}
            key={filter.id}
            onClick={() => setStampFilter(filter.id)}
            type="button"
          >{filter.label}</button>
        ))}
      </div>
      <ol
        aria-label="Carimbos do Passaporte MG"
        className={styles.stampGrid}
        data-testid="collection-passport-rail"
        tabIndex={0}
      >
        {content.cities.map((city, index) => {
          const discoveredName = travel.discoveredCities[city.id]
          const found = Boolean(discoveredName)
          if (stampFilter === 'descobertas' && !found) return null
          if (stampFilter === 'bloqueadas' && found) return null
          const displayName = found ? (discoveredName ?? city.name) : 'Cidade não descoberta'
          const sealLabel = found ? passportSealLabel(city.id, city.name) : 'MG'
          return <li className={found ? styles.stampFound : styles.stampLocked} data-city-card={city.id} data-found={found ? 'true' : 'false'} key={city.id}>
            <button
              aria-disabled={found ? undefined : 'true'}
              aria-haspopup={found ? 'dialog' : undefined}
              aria-label={found ? `Abrir caderno de ${city.name}` : `Cidade ${index + 1} não descoberta, caderno bloqueado`}
              onClick={(event) => {
                if (!found) return
                notebookTriggerRef.current = event.currentTarget
                setSelectedCityId(city.id)
              }}
              onFocus={(event) => {
                const item = event.currentTarget.closest('li')
                if (typeof item?.scrollIntoView === 'function') item.scrollIntoView({ block: 'nearest', inline: 'nearest' })
              }}
            >
              <span className={styles.stampIndex}>{String(index + 1).padStart(2, '0')}</span>
              <span aria-hidden="true" className={styles.stampSeal} data-seal-label={sealLabel}>{sealLabel}</span>
              <strong className={styles.stampName}>{displayName}</strong>
              <small className={styles.stampMeta}>{found ? 'Carimbo conquistado' : 'Continue explorando'}</small>
            </button>
          </li>
        })}
      </ol>
      {(stampFilter === 'descobertas' && discoveredCount === 0)
        || (stampFilter === 'bloqueadas' && discoveredCount === content.cities.length) ? (
        <p className={styles.stampEmpty} data-testid="collection-stamp-empty">
          {stampFilter === 'descobertas' ? 'Nenhum carimbo conquistado ainda — jogue para descobrir.' : 'Nada bloqueado: você já conhece todas as cidades.'}
        </p>
      ) : null}
    </section>

    {backup ? <section className={styles.dataSection} aria-labelledby="collection-data-title">
      <div className={styles.sectionHeading}>
        <div>
          <p className={styles.eyebrow}>Cópia de segurança</p>
          <h2 id="collection-data-title">Seus dados</h2>
        </div>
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
          onChange={handleRestoreFileChosen}
          ref={restoreInputRef}
          tabIndex={-1}
          type="file"
        />
      </div>
      {pendingRestoreFile ? <div className={styles.dataConfirm}>
        <p>Aplicar <strong>{pendingRestoreFile.name}</strong>? O progresso atual deste navegador será substituído.</p>
        <button data-testid="collection-backup-confirm" onClick={applyRestoreCopy} type="button">Aplicar cópia</button>
        <button onClick={cancelRestoreCopy} type="button">Cancelar</button>
      </div> : null}
      {backupStatus ? <p className={backupStatus.ok ? styles.dataStatusOk : styles.dataStatusError} role="status">{backupStatus.message}</p> : null}
    </section> : null}

    {noProgress ? <footer className={styles.callToAction}>
      <div>
        <p className={styles.eyebrow}>Primeira descoberta</p>
        <h2>Sua coleção começa em uma fotografia.</h2>
      </div>
      <button onClick={onPlay}>Jogar para descobrir</button>
    </footer> : null}
    {selectedEntry ? <CityNotebook entry={selectedEntry} onClose={closeNotebook} /> : null}
  </section>
}

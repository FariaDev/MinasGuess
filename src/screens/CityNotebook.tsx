import { useEffect, useId, useRef, useState } from 'react'
import type { CityNotebookEntry, CityNotebookImage } from '../content/city-notebook'
import type { CityTravelIntent } from '../persistence/travel-intent'
import { cityLearnMoreUrl, cityPlanningUrl, PLANNING_ACCESS_WARNING, PLANNING_LINK_LABEL } from '../util/external-links'
import { renderCityShareCardFile } from './city-share-card'
import { buildCitySharePayload, deliverCityShare } from './city-share'
import { ImageViewer, type ImageCredit } from './ImageViewer'
import { ResponsiveImage } from './ResponsiveImage'
import { TravelIntentControls } from './TravelIntentControls'
import styles from './CityNotebook.module.css'

export function CityNotebook({ entry, intent = null, stampUnlocked = true, guideAction, onIntentChange, onClose }: Readonly<{
  entry: CityNotebookEntry
  intent?: CityTravelIntent | null
  stampUnlocked?: boolean
  /** Published visit guide of this city, when it exists. */
  guideAction?: Readonly<{ label: string; onOpen: () => void }>
  onIntentChange?: (intent: CityTravelIntent | null) => void
  onClose: () => void
}>) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const viewerTriggerRef = useRef<HTMLButtonElement>(null)
  const sourcesPanelId = useId()
  const [viewerImage, setViewerImage] = useState<CityNotebookImage | null>(null)
  const [shareState, setShareState] = useState<'idle' | 'pending' | 'shared' | 'copied' | 'manual'>('idle')
  const [sourcesOpen, setSourcesOpen] = useState(false)
  const sharePayload = buildCitySharePayload(
    entry,
    new URL(import.meta.env.BASE_URL, window.location.origin).toString(),
  )

  useEffect(() => {
    const dialog = dialogRef.current
    const previousOverflow = document.documentElement.style.overflow
    const previousBodyMinWidth = document.body.style.minWidth
    document.documentElement.style.overflow = 'hidden'
    document.body.style.minWidth = '0'
    if (dialog && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal()
      else dialog.setAttribute('open', '')
      dialog.focus()
    }
    return () => {
      if (dialog?.open && typeof dialog.close === 'function') dialog.close()
      document.documentElement.style.overflow = previousOverflow
      document.body.style.minWidth = previousBodyMinWidth
    }
  }, [])

  const openViewer = (image: CityNotebookImage, trigger: HTMLButtonElement) => {
    viewerTriggerRef.current = trigger
    setViewerImage(image)
  }

  const closeViewer = () => {
    setViewerImage(null)
    window.requestAnimationFrame(() => viewerTriggerRef.current?.focus())
  }

  useEffect(() => {
    if (shareState !== 'shared' && shareState !== 'copied') return
    const timerId = window.setTimeout(() => setShareState('idle'), 3_000)
    return () => window.clearTimeout(timerId)
  }, [shareState])

  const shareCity = async () => {
    setShareState('pending')
    const cardFile = await renderCityShareCardFile(entry)
    const outcome = await deliverCityShare(sharePayload, {
      share: typeof navigator.share === 'function' ? (data) => navigator.share(data) : undefined,
      canShare: typeof navigator.canShare === 'function' ? (data) => navigator.canShare(data) : undefined,
      copy: typeof navigator.clipboard?.writeText === 'function'
        ? (text) => navigator.clipboard.writeText(text)
        : undefined,
    }, cardFile)
    setShareState(outcome === 'cancelled' ? 'idle' : outcome)
  }

  return <>
    <dialog
      aria-labelledby="city-notebook-title"
      className={styles.dialog}
      data-testid="city-notebook"
      onCancel={(event) => { event.preventDefault(); onClose() }}
      ref={dialogRef}
      tabIndex={-1}
    >
      <div className={styles.sheet}>
        <header className={styles.header}>
          <div className={styles.titleBlock}>
            <p className={styles.eyebrow}>{stampUnlocked ? 'Caderno da cidade' : 'Anotação de passagem'}</p>
            <h2 id="city-notebook-title">{entry.name}</h2>
          </div>
          <button
            aria-label={`Fechar Caderno da Cidade de ${entry.name}`}
            className={styles.closeButton}
            data-testid="city-notebook-close"
            onClick={onClose}
            type="button"
          >
            Fechar
          </button>
        </header>

        <p className={styles.curiosity}>{entry.curiosity}</p>

        <section className={styles.travelSection} aria-labelledby="city-notebook-travel-title" data-testid="city-notebook-travel-card">
          <header className={styles.travelHeader}>
            <div className={styles.travelLead}>
              <p className={styles.eyebrow}>Por que conhecer</p>
              <h3 id="city-notebook-travel-title">{entry.reasonToVisit}</h3>
            </div>
            <div className={styles.stayMeta}>
              <span>Ritmo ideal</span>
              <strong>{idealStayLabel(entry.idealStay)}</strong>
            </div>
          </header>

          <div className={styles.travelDetails}>
            <section className={styles.detailBlock} aria-labelledby="city-notebook-experiences-title">
              <h4 id="city-notebook-experiences-title"><span aria-hidden="true">01</span>Experiências</h4>
              <ul>{entry.experiences.map((experience) => <li key={experience}>{experience}</li>)}</ul>
            </section>
            <section className={styles.detailBlock} aria-labelledby="city-notebook-nearby-title">
              <h4 id="city-notebook-nearby-title"><span aria-hidden="true">02</span>Combine com</h4>
              <ul>{entry.nearbyCities.map((city) => <li key={city.id}>{city.name}</li>)}</ul>
            </section>
          </div>

          <div className={styles.travelMeta}>
            <div className={styles.profileBlock} aria-label="Perfil da viagem">
              <span className={styles.metaLabel}>Perfil da viagem</span>
              <div className={styles.profileTags}>
                {entry.travelProfiles.map((profile) => <span key={profile}>{profile}</span>)}
              </div>
            </div>
            {onIntentChange ? <div className={styles.intentBlock}>
              <TravelIntentControls cityName={entry.name} value={intent} onChange={onIntentChange} />
            </div> : null}
          </div>

          <div className={styles.planningBlock}>
            <a className={styles.planningLink} href={cityPlanningUrl(entry.id)} rel="noreferrer" target="_blank">
              {PLANNING_LINK_LABEL}
            </a>
            {guideAction ? <button
              className={styles.planningLink}
              data-testid="city-notebook-guide"
              onClick={guideAction.onOpen}
              type="button"
            >{guideAction.label}</button> : null}
            <small>{PLANNING_ACCESS_WARNING}</small>
          </div>
          {!stampUnlocked ? <p className={styles.stampLockedNote} data-testid="city-notebook-stamp-locked">
            Você passou por esta cidade na rota. Acerte-a em outra partida para conquistar o carimbo e compartilhá-lo.
          </p> : null}
        </section>

        {shareState === 'shared' || shareState === 'copied' || shareState === 'manual' ? <div className={styles.shareFeedback}>
          <p
            aria-atomic="true"
            aria-live="polite"
            data-testid="city-notebook-share-status"
            role="status"
          >
            {shareState === 'shared'
              ? 'Carimbo compartilhado.'
              : shareState === 'copied'
                ? 'Carimbo copiado.'
                : 'Não foi possível compartilhar ou copiar. Selecione o texto abaixo e copie manualmente.'}
          </p>
          {shareState === 'manual' ? <textarea
            aria-label="Texto do carimbo para copiar manualmente"
            className={styles.shareManual}
            data-testid="city-notebook-share-manual"
            onFocus={(event) => event.currentTarget.select()}
            readOnly
            rows={6}
            value={sharePayload.clipboardText}
          /> : null}
        </div> : null}

        <div className={styles.photos}>
          {entry.images.map((image, index) => <figure
            className={styles.photo}
            data-testid={`city-notebook-photo-${index + 1}`}
            key={image.media.assetId}
          >
            <button
              className={styles.photoHit}
              onClick={(event) => openViewer(image, event.currentTarget)}
              type="button"
            >
              <span className={styles.photoHitLabel}>Ampliar fotografia</span>
              <span className={styles.photoVisual}>
                <ResponsiveImage
                  alt=""
                  media={image.media}
                  sizes="(max-width: 42rem) 100vw, 34rem"
                  loading={index === 0 ? 'eager' : 'lazy'}
                />
              </span>
            </button>
            <figcaption>
              <strong>{image.label}</strong>
            </figcaption>
          </figure>)}
        </div>

        <footer className={styles.footer}>
          <div className={styles.actions}>
            {stampUnlocked ? <button
              aria-label={`Compartilhar carimbo de ${entry.name}`}
              className={styles.shareButton}
              data-testid="city-notebook-share"
              disabled={shareState === 'pending'}
              onClick={() => void shareCity()}
              type="button"
            >
              {shareState === 'pending' ? 'Compartilhando…' : 'Compartilhar'}
            </button> : null}
            <a
              className={styles.secondaryAction}
              href={cityLearnMoreUrl(entry.name)}
              rel="noreferrer"
              target="_blank"
            >Contexto da cidade</a>
            <button
              aria-controls={sourcesPanelId}
              aria-expanded={sourcesOpen}
              className={styles.secondaryAction}
              onClick={() => setSourcesOpen((open) => !open)}
              type="button"
            >Fontes</button>
          </div>
          <div className={styles.sourcesPanel} hidden={!sourcesOpen} id={sourcesPanelId}>
            {sourcesOpen ? entry.images.map((image, index) => <section key={image.media.assetId}>
              <p>
                <span className={styles.sourceTitleLabel}>Título original da fonte</span>
                {image.credit.title || `Fotografia ${index + 1}`}
              </p>
              <dl>
                <div><dt>Autor</dt><dd>{image.credit.author}</dd></div>
                <div><dt>Crédito</dt><dd>{image.credit.credit}</dd></div>
                <div><dt>Alterações</dt><dd>{image.credit.processing}</dd></div>
                <div>
                  <dt>Licença</dt>
                  <dd>{image.credit.licenseUrl
                    ? <a href={image.credit.licenseUrl} rel="noreferrer" target="_blank">{image.credit.licenseName}</a>
                    : image.credit.licenseName}</dd>
                </div>
              </dl>
              <a
                aria-label={`Abrir fonte de ${entry.name}: ${image.label}`}
                href={image.credit.sourceUrl}
                rel="noreferrer"
                target="_blank"
              >Ver fonte</a>
            </section>) : null}
          </div>
        </footer>
      </div>
    </dialog>

    {viewerImage ? <ImageViewer
      ariaLabel={`${entry.name}, fotografia ${viewerImage.order + 1} em tela cheia`}
      title={`${entry.name} · fotografia ${viewerImage.order + 1}`}
      media={viewerImage.media}
      credit={viewerCredit(viewerImage)}
      revealSource
      placement={null}
      onDiscoverFetimon={() => undefined}
      onClose={closeViewer}
    /> : null}
  </>
}

function idealStayLabel(value: CityNotebookEntry['idealStay']): string {
  if (value === 'bate-volta') return 'Bate-volta'
  if (value === 'um-dia') return 'Um dia'
  return 'Fim de semana'
}

function viewerCredit(image: CityNotebookImage): ImageCredit {
  return {
    sourceName: `${image.credit.author} · ${image.credit.credit}`,
    licenseName: image.credit.licenseName,
    licenseUrl: image.credit.licenseUrl,
    sourceUrl: image.credit.sourceUrl,
  }
}

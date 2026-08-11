import { useEffect, useRef, useState } from 'react'
import type { CityNotebookEntry, CityNotebookImage } from '../content/city-notebook'
import { ImageViewer, type ImageCredit } from './ImageViewer'
import { ResponsiveImage } from './ResponsiveImage'
import styles from './CityNotebook.module.css'

export function CityNotebook({ entry, onClose }: Readonly<{
  entry: CityNotebookEntry
  onClose: () => void
}>) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const viewerTriggerRef = useRef<HTMLButtonElement>(null)
  const [viewerImage, setViewerImage] = useState<CityNotebookImage | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    const previousOverflow = document.documentElement.style.overflow
    const previousBodyMinWidth = document.body.style.minWidth
    document.documentElement.style.overflow = 'hidden'
    document.body.style.minWidth = '0'
    if (dialog && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal()
      else dialog.setAttribute('open', '')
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

  return <>
    <dialog
      aria-labelledby="city-notebook-title"
      className={styles.dialog}
      data-testid="city-notebook"
      onCancel={(event) => { event.preventDefault(); onClose() }}
      ref={dialogRef}
    >
      <div className={styles.sheet}>
        <header className={styles.header}>
          <div>
            <p>Caderno da Cidade</p>
            <h2 id="city-notebook-title">{entry.name}</h2>
            <span>Carimbo conquistado</span>
          </div>
          <button
            autoFocus
            aria-label={`Fechar Caderno da Cidade de ${entry.name}`}
            className={styles.closeButton}
            data-testid="city-notebook-close"
            onClick={onClose}
          >
            Fechar
          </button>
        </header>

        <section className={styles.curiosity} aria-labelledby="city-notebook-curiosity">
          <p id="city-notebook-curiosity">Curiosidade</p>
          <div>{entry.curiosity}</div>
        </section>

        <div className={styles.photos}>
          {entry.images.map((image, index) => <figure
            className={styles.photo}
            data-testid={`city-notebook-photo-${index + 1}`}
            key={image.media.assetId}
          >
            <div className={styles.photoVisual}>
              <ResponsiveImage
                media={image.media}
                sizes="(max-width: 42rem) 100vw, 28rem"
                loading={index === 0 ? 'eager' : 'lazy'}
              />
            </div>
            <figcaption>
              <p>Fotografia {index + 1} de {entry.images.length}</p>
              <h3>{image.credit.title}</h3>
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
              <div className={styles.photoActions}>
                <button onClick={(event) => openViewer(image, event.currentTarget)}>Ampliar fotografia</button>
                <a href={image.credit.sourceUrl} rel="noreferrer" target="_blank">Ver fonte</a>
              </div>
            </figcaption>
          </figure>)}
        </div>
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

function viewerCredit(image: CityNotebookImage): ImageCredit {
  return {
    sourceName: `${image.credit.author} · ${image.credit.credit}`,
    licenseName: image.credit.licenseName,
    licenseUrl: image.credit.licenseUrl,
    sourceUrl: image.credit.sourceUrl,
  }
}

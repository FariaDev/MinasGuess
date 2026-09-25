import { cityGuideFor } from '../../content/santa-rita-guide'
import styles from './CityGuide.module.css'

/**
 * Public visit guide for one city.
 *
 * Rendered inside the app shell with its own route (`?screen=<guide>`), so it
 * can be linked from the Home navigation and from the city notebook without
 * starting or interrupting a match.
 */
export function CityGuide({ cityId, onBack, onPlay }: Readonly<{
  cityId: string
  onBack: () => void
  onPlay?: () => void
}>) {
  const guide = cityGuideFor(cityId)
  if (!guide) {
    return <section className={styles.guide} aria-labelledby="city-guide-title">
      <h1 className={styles.missingTitle} id="city-guide-title">Guia em preparação</h1>
      <p className={styles.missingCopy}>Esta cidade ainda não tem um guia de visita publicado.</p>
      <button className={styles.textButton} onClick={onBack} type="button">Voltar</button>
    </section>
  }

  const curatedAt = new Date(`${guide.curatedAt}T12:00:00.000Z`)
  const curatedAtLabel = Number.isFinite(curatedAt.getTime())
    ? curatedAt.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' })
    : guide.curatedAt

  return <section className={styles.guide} aria-labelledby="city-guide-title" data-testid="city-guide">
    <header className={styles.masthead}>
      <div>
        <p className={styles.eyebrow}>Guia de visita · Sul de Minas</p>
        <h1 id="city-guide-title">{guide.title}</h1>
      </div>
      <p className={styles.standfirst}>{guide.standfirst}</p>
    </header>

    <div className={styles.accessBar}>
      <span className={styles.accessTag} data-testid="city-guide-review-tag">Curadoria inicial</span>
      <p>{guide.accessNote}</p>
      <small>Primeira versão montada em {curatedAtLabel}.</small>
    </div>

    <ol className={styles.experiences} data-testid="city-guide-experiences">
      {guide.experiences.map((experience, index) => <li className={styles.experience} data-guide-experience={experience.id} key={experience.id}>
        <article aria-labelledby={`city-guide-${experience.id}-title`}>
          <header className={styles.experienceHead}>
            <span aria-hidden="true" className={styles.index}>{String(index + 1).padStart(2, '0')}</span>
            <div>
              <h2 id={`city-guide-${experience.id}-title`}>{experience.title}</h2>
              <p className={styles.place}>{experience.place}</p>
            </div>
          </header>

          <p className={styles.proposal}>{experience.proposal}</p>

          <div className={styles.details}>
            <section aria-labelledby={`city-guide-${experience.id}-combine`}>
              <h3 id={`city-guide-${experience.id}-combine`}>Como aproveitar</h3>
              <ul>
                {experience.combine.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </section>
            <section className={styles.confirmBlock} aria-labelledby={`city-guide-${experience.id}-confirm`}>
              <h3 id={`city-guide-${experience.id}-confirm`}>Confirme antes de ir</h3>
              <p>{experience.confirm}</p>
            </section>
          </div>

          <footer className={styles.sources}>
            <h3>Fontes desta indicação</h3>
            <ul>
              {experience.sources.map((source) => <li key={source.id}>
                <a
                  aria-label={`Abrir fonte: ${source.page} (${source.publisher})`}
                  href={source.url}
                  rel="noreferrer"
                  target="_blank"
                >
                  <strong>{source.publisher}</strong>
                  <span>{source.page}</span>
                  <small>{source.kind === 'oficial' ? 'Fonte oficial' : 'Fonte primária'}</small>
                </a>
              </li>)}
            </ul>
          </footer>
        </article>
      </li>)}
    </ol>

    <aside className={styles.review} data-testid="city-guide-review">
      <h2>{guide.review.title}</h2>
      <p>{guide.review.text}</p>
    </aside>

    <div className={styles.actions}>
      <button className={styles.textButton} onClick={onBack} type="button">Voltar</button>
      {onPlay ? <button className={styles.playButton} onClick={onPlay} type="button">Jogar MinasGuess</button> : null}
    </div>
  </section>
}

import { BrandNavbarMark } from '../brand/Brand'
import { FETIMONS } from '../collectibles/catalog'
import type { ContentCity } from '../content/schema'
import type { FetimonCollectionProgress } from '../persistence/fetimon-collection'
import type { TravelProgress } from '../persistence/travel-stamp'
import styles from './Collection.module.css'

export function Collection({ cities, fetimons, travel, onBack, onPlay }: Readonly<{
  cities: readonly ContentCity[]
  fetimons: FetimonCollectionProgress
  travel: TravelProgress
  onBack: () => void
  onPlay: () => void
}>) {
  const foundCount = fetimons.foundIds.length
  const discoveredCount = Object.keys(travel.discoveredCities).length
  const noProgress = foundCount === 0 && discoveredCount === 0

  return <section className={styles.screen} aria-labelledby="collection-title" data-testid="collection-screen">
    <nav className={styles.topbar} aria-label="Navegação da coleção">
      <button className={styles.brand} onClick={onBack} aria-label="Voltar"><BrandNavbarMark /></button>
      <button className={styles.backButton} onClick={onBack}>Voltar</button>
    </nav>

    <header className={styles.hero}>
      <div>
        <p className={styles.eyebrow}>Descobertas deste navegador</p>
        <h1 id="collection-title">Sua coleção.</h1>
      </div>
      <p>Os Fetimons aparecem em pistas especiais. Cada cidade reconhecida pela primeira vez também ganha um lugar permanente no Passaporte MG.</p>
    </header>

    <section className={styles.fetimonSection} aria-labelledby="fetimon-collection-title">
      <div className={styles.sectionHeading}>
        <div>
          <p className={styles.eyebrow}>Coleção FETIN</p>
          <h2 id="fetimon-collection-title">Fetimons encontrados</h2>
        </div>
        <strong aria-label={`${foundCount} de ${FETIMONS.length} Fetimons encontrados`}>{foundCount}/{FETIMONS.length}</strong>
      </div>
      <div className={styles.fetimonGrid}>
        {FETIMONS.map((fetimon, index) => {
          const found = fetimons.foundIds.includes(fetimon.id)
          return <article
            className={`${styles.fetimonCard} ${found ? styles.fetimonFound : styles.fetimonLocked}`}
            data-found={found ? 'true' : 'false'}
            data-fetimon-card={fetimon.id}
            key={fetimon.id}
          >
            <span className={styles.cardIndex}>{String(index + 1).padStart(2, '0')}</span>
            <div className={styles.fetimonArt}>
              <img
                alt={found ? fetimon.accessibleDescription : ''}
                aria-hidden={found ? undefined : 'true'}
                src={fetimon.assetSrc}
              />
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
        <strong aria-label={`${discoveredCount} de ${cities.length} cidades descobertas`}>{discoveredCount}/{cities.length}</strong>
      </div>
      <ol className={styles.stampGrid}>
        {cities.map((city, index) => {
          const discoveredName = travel.discoveredCities[city.id]
          const found = Boolean(discoveredName)
          return <li className={found ? styles.stampFound : styles.stampLocked} data-city-card={city.id} data-found={found ? 'true' : 'false'} key={city.id}>
            <span>{String(index + 1).padStart(2, '0')}</span>
            <div aria-hidden="true">MG</div>
            <strong>{found ? discoveredName : 'Cidade não descoberta'}</strong>
            <small>{found ? 'Carimbo conquistado' : 'Continue explorando'}</small>
          </li>
        })}
      </ol>
    </section>

    {noProgress ? <footer className={styles.callToAction}>
      <div>
        <p className={styles.eyebrow}>Primeira descoberta</p>
        <h2>Sua coleção começa em uma fotografia.</h2>
      </div>
      <button onClick={onPlay}>Jogar para descobrir</button>
    </footer> : null}
  </section>
}

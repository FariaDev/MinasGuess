import { useState } from 'react'
import type { JokerCardProgress, JokerCardUseStatus } from '../persistence/joker-card'
import styles from './CollectionJokerCard.module.css'

export type JokerCardUseOutcome = Readonly<{
  status: JokerCardUseStatus
  /** City stamped by this attempt, when the card was really spent here. */
  cityName: string | null
  unlockedSecretTitles: readonly string[]
}>

export type CollectionJokerCardPort = Readonly<{
  progress: JokerCardProgress
  onUse: (cityId: string) => JokerCardUseOutcome
}>

export type JokerCardCityOption = Readonly<{
  id: string
  name: string
  discovered: boolean
}>

/**
 * Carta Coringa chapter of the Collection.
 *
 * It is the only place in the Collection that reveals the names of locked
 * cities: the Album keeps showing “Cidade não descoberta”, as before. Spending
 * the card needs an explicit confirmation and never touches matches, hits,
 * score or ranking.
 */
export function CollectionJokerCard({ port, cities, onOpenCity }: Readonly<{
  port: CollectionJokerCardPort
  cities: readonly JokerCardCityOption[]
  onOpenCity?: (cityId: string, trigger: HTMLButtonElement) => void
}>) {
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [outcome, setOutcome] = useState<JokerCardUseOutcome | null>(null)
  const [usedName, setUsedName] = useState<string | null>(null)
  const lockedCities = cities.filter((city) => !city.discovered)
  const usedCityId = port.progress.usedCityId
  const usedCity = usedCityId ? cities.find((city) => city.id === usedCityId) ?? null : null

  const startConfirmation = () => {
    if (!selectedCityId) return
    setOutcome(null)
    setConfirming(true)
  }

  const confirm = () => {
    if (!selectedCityId) return
    const result = port.onUse(selectedCityId)
    setConfirming(false)
    setOutcome(result)
    if (result.status === 'used') setUsedName(result.cityName)
    if (result.status !== 'used') setSelectedCityId(null)
  }

  const cancel = () => {
    setConfirming(false)
    setOutcome(null)
  }

  const isUsed = usedCityId !== null || usedName !== null
  const selectedName = cities.find((city) => city.id === selectedCityId)?.name ?? null
  const message = outcome ? outcomeMessage(outcome, selectedName) : null

  return <section className={styles.chapter} aria-labelledby="collection-joker-title" data-testid="collection-joker">
    <div className={styles.heading}>
      <div>
        <p className={styles.eyebrow}>Uma escolha só</p>
        <h2 id="collection-joker-title">Carta Coringa</h2>
      </div>
      <span
        className={isUsed ? styles.statusUsed : styles.statusReady}
        data-testid="collection-joker-status"
      >
        {isUsed ? 'Usada' : 'Disponível'}
      </span>
    </div>

    <p className={styles.lead}>
      A Carta Coringa descobre uma cidade bloqueada sem passar pelo Quiz: o carimbo entra no
      Passaporte, o Caderno abre e o compartilhamento libera. Ela não muda acertos, pontuação,
      ranking nem o número de partidas — e vale uma vez por progresso salvo neste navegador (ou
      na cópia que você restaurar).
    </p>

    {isUsed ? <div className={styles.result} data-testid="collection-joker-used">
      <p>
        <strong>Usada em {usedCity?.name ?? usedName}.</strong> O carimbo, o Caderno e o
        compartilhamento dessa cidade já estão liberados na Coleção.
      </p>
      {usedCityId && onOpenCity ? <button
        className={styles.textButton}
        onClick={(event) => onOpenCity(usedCityId, event.currentTarget)}
        type="button"
      >Abrir caderno de {usedCity?.name ?? usedName}</button> : null}
    </div> : lockedCities.length === 0 ? <div className={styles.result} data-testid="collection-joker-complete">
      <p>
        <strong>Todas as cidades já foram descobertas.</strong> A carta continua guardada, sem
        gasto: não há mais cidade bloqueada para carimbar.
      </p>
    </div> : <>
      <fieldset className={styles.selector} data-testid="collection-joker-selector">
        <legend>Escolha a cidade bloqueada que vai receber o carimbo</legend>
        <p className={styles.selectorHint}>
          Os nomes abaixo aparecem só aqui: no Álbum, cidade bloqueada continua sem nome.
        </p>
        <div className={styles.options} tabIndex={0}>
          {lockedCities.map((city, index) => <label className={styles.option} data-joker-city={city.id} key={city.id}>
            <input
              checked={selectedCityId === city.id}
              disabled={confirming}
              name="joker-city"
              onChange={() => {
                setSelectedCityId(city.id)
                setOutcome(null)
              }}
              type="radio"
              value={city.id}
            />
            <span aria-hidden="true" className={styles.optionIndex}>{String(index + 1).padStart(2, '0')}</span>
            <span className={styles.optionName}>{city.name}</span>
          </label>)}
        </div>
      </fieldset>

      {confirming ? <div className={styles.confirm} data-testid="collection-joker-confirm-panel">
        <p>
          Gastar a Carta Coringa em <strong>{selectedName}</strong>? A carta é única neste
          progresso e não volta atrás.
        </p>
        <div className={styles.actions}>
          <button className={styles.confirmButton} onClick={confirm} type="button">Confirmar e carimbar</button>
          <button className={styles.textButton} onClick={cancel} type="button">Cancelar</button>
        </div>
      </div> : <div className={styles.actions}>
        <button
          className={styles.primaryButton}
          data-testid="collection-joker-use"
          disabled={selectedCityId === null}
          onClick={startConfirmation}
          type="button"
        >Usar Carta Coringa</button>
        <small className={styles.readyHint}>
          {selectedCityId
            ? `${selectedName} será descoberta e entra nas metas de cidades.`
            : 'Escolha uma cidade da lista para continuar.'}
        </small>
      </div>}
    </>}

    {message ? <p
      className={outcome?.status === 'used' ? styles.statusOk : styles.statusError}
      data-joker-status={outcome?.status}
      data-testid="collection-joker-message"
      role="status"
    >{message}</p> : null}
  </section>
}

function outcomeMessage(outcome: JokerCardUseOutcome, selectedName: string | null): string {
  const secrets = outcome.unlockedSecretTitles.length > 0
    ? ` Segredo desbloqueado: ${outcome.unlockedSecretTitles.join(', ')}.`
    : ''
  switch (outcome.status) {
    case 'used':
      return `Carta gasta: ${outcome.cityName ?? selectedName ?? 'cidade'} entrou na Coleção como carimbo completo.${secrets}`
    case 'already-used':
      return 'Esta carta já foi usada neste progresso. O carimbo veio da primeira vez.'
    case 'already-discovered':
      return `${selectedName ?? 'Essa cidade'} já estava descoberta — a carta não foi gasta.`
    case 'all-discovered':
      return 'Todas as cidades já estão descobertas — a carta continua guardada, sem gasto.'
    default:
      return 'Não foi possível guardar a descoberta. A carta continua disponível: tente de novo.'
  }
}

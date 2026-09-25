import { useRef, useState } from 'react'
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
  /**
   * Absent in a preview route: the chapter then explains that nothing is written
   * there instead of answering with a spend that never happened.
   */
  onUse?: (cityId: string) => Promise<JokerCardUseOutcome>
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
 * the card needs an explicit confirmation, runs one attempt at a time and never
 * touches matches, hits, score or ranking. The progress prop is the single
 * source of truth for what is shown: a restored copy can make the card
 * available again while this chapter is on screen.
 */
export function CollectionJokerCard({ port, cities, onOpenCity }: Readonly<{
  port: CollectionJokerCardPort
  cities: readonly JokerCardCityOption[]
  onOpenCity?: (cityId: string, trigger: HTMLButtonElement) => void
}>) {
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null)
  /**
   * City the player asked to confirm. It is only shown while that city is still
   * the selected locked one, so a card restored (or spent) behind our back never
   * leaves a stale question open.
   */
  const [asking, setAsking] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [outcome, setOutcome] = useState<JokerCardUseOutcome | null>(null)
  const pendingRef = useRef(false)
  const usedCityId = port.progress.usedCityId
  const usedCity = usedCityId ? cities.find((city) => city.id === usedCityId) ?? null : null
  const lockedCities = cities.filter((city) => !city.discovered)
  // A restored copy may have stamped the selected city behind our back.
  const selectedCity = lockedCities.find((city) => city.id === selectedCityId) ?? null
  const onUse = port.onUse
  const confirming = asking !== null && asking === selectedCity?.id
  // The card state is the single source of truth for what is shown: an answer
  // only survives while it still matches it, so restoring a copy that predates
  // the use brings the selector back — without a reload and without an effect.
  const expectsUsedCard = outcome?.status === 'used' || outcome?.status === 'already-used'
  // The answers that describe an unknown card: the tab could not confirm the
  // spend nor the return, so they must survive either state of the record.
  const unsettled = outcome?.status === 'unconfirmed'
  const cardStateMatches = unsettled || outcome?.status === 'undo-failed' || expectsUsedCard === (usedCityId !== null)
  const message = outcome !== null && cardStateMatches
    ? outcomeMessage(outcome, selectedCity?.name ?? null)
    : null

  const startConfirmation = () => {
    if (!selectedCity) return
    setOutcome(null)
    setAsking(selectedCity.id)
  }

  const confirm = async () => {
    if (!selectedCity || !onUse || pendingRef.current) return
    // One attempt at a time: the browser lock serializes across tabs, and this
    // guard keeps a double click from queueing the same city twice.
    pendingRef.current = true
    setPending(true)
    try {
      const result = await onUse(selectedCity.id)
      setOutcome(result)
      setAsking(null)
      if (result.status !== 'used') setSelectedCityId(null)
    } finally {
      pendingRef.current = false
      setPending(false)
    }
  }

  const cancel = () => {
    setAsking(null)
    setOutcome(null)
  }

  const isUsed = usedCityId !== null

  return <section className={styles.chapter} aria-labelledby="collection-joker-title" data-testid="collection-joker">
    <div className={styles.heading}>
      <div>
        <p className={styles.eyebrow}>Uma escolha só</p>
        <h2 id="collection-joker-title">Carta Coringa</h2>
      </div>
      <span
        className={isUsed && !unsettled ? styles.statusUsed : unsettled ? styles.statusPending : styles.statusReady}
        data-testid="collection-joker-status"
      >
        {unsettled ? 'Em conferência' : isUsed ? 'Usada' : 'Disponível'}
      </span>
    </div>

    <p className={styles.lead}>
      A Carta Coringa descobre uma cidade bloqueada sem passar pelo Quiz: o carimbo entra no
      Passaporte, o Caderno abre e o compartilhamento libera. Ela não muda acertos, pontuação,
      ranking nem o número de partidas — e vale uma vez por progresso salvo neste navegador (ou
      na cópia que você restaurar).
    </p>

    {/* An unknown state claims nothing: no “Usada”, no selector and no spend
        offered while the card record cannot be confirmed. */}
    {unsettled ? null : isUsed ? <div className={styles.result} data-testid="collection-joker-used">
      <p>
        <strong>{usedCity ? `Usada em ${usedCity.name}.` : 'Usada em uma cidade fora do catálogo atual.'}</strong> O
        carimbo, o Caderno e o compartilhamento dessa cidade já estão liberados na Coleção.
      </p>
      {usedCity && onOpenCity ? <button
        className={styles.textButton}
        onClick={(event) => onOpenCity(usedCity.id, event.currentTarget)}
        type="button"
      >Abrir caderno de {usedCity.name}</button> : null}
    </div> : !onUse ? <div className={styles.preview} data-testid="collection-joker-preview">
      <p>
        <strong>Prévia de revisão.</strong> A carta aparece como no jogo, mas esta tela é uma
        prévia: usar a Carta Coringa aqui não grava nada neste navegador.
      </p>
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
              disabled={confirming || pending}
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
          Gastar a Carta Coringa em <strong>{selectedCity?.name}</strong>? A carta é única neste
          progresso e não volta atrás.
        </p>
        <div className={styles.actions}>
          <button
            aria-busy={pending}
            className={styles.confirmButton}
            disabled={pending}
            onClick={() => { void confirm() }}
            type="button"
          >{pending ? 'Carimbando…' : 'Confirmar e carimbar'}</button>
          <button className={styles.textButton} disabled={pending} onClick={cancel} type="button">Cancelar</button>
        </div>
      </div> : <div className={styles.actions}>
        <button
          className={styles.primaryButton}
          data-testid="collection-joker-use"
          disabled={!selectedCity}
          onClick={startConfirmation}
          type="button"
        >Usar Carta Coringa</button>
        <small className={styles.readyHint}>
          {selectedCity
            ? `${selectedCity.name} será descoberta e entra nas metas de cidades.`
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
  const city = outcome.cityName ?? selectedName ?? 'a cidade escolhida'
  switch (outcome.status) {
    case 'used':
      return `Carta gasta: ${city} entrou na Coleção como carimbo completo.${secrets}`
    case 'already-used':
      return 'Esta carta já foi usada neste progresso. O carimbo veio da primeira vez.'
    case 'already-discovered':
      return `${city} já estava descoberta — a carta não foi gasta.`
    case 'all-discovered':
      return 'Todas as cidades já estão descobertas — a carta continua guardada, sem gasto.'
    case 'undo-failed':
      return 'Não foi possível guardar a descoberta nem confirmar a devolução da carta. Recarregue a página antes de tentar de novo.'
    case 'unconfirmed':
      return 'O navegador não confirmou o estado da carta, e nenhum carimbo entrou no Passaporte. Recarregue a página antes de tentar de novo: se a gravação tiver sido aceita, o carimbo entra quando a leitura voltar.'
    case 'unsupported':
      return 'Este navegador não oferece a trava entre abas que garante o uso único da carta. A carta não foi gasta: tente em um navegador atualizado.'
    default:
      return 'Não foi possível guardar a descoberta. A carta continua disponível: tente de novo.'
  }
}

import { useEffect, useRef, useState } from 'react'
import type { OfflinePreparationProgress, OfflinePreparationRequest } from '../app/offline-match'
import styles from './OfflinePreparation.module.css'

export type { OfflinePreparationRequest } from '../app/offline-match'

type PreparationState =
  | Readonly<{ phase: 'idle' }>
  | Readonly<{ phase: 'checking' }>
  | Readonly<{ phase: 'confirm'; request: OfflinePreparationRequest }>
  | Readonly<{ phase: 'preparing'; progress: OfflinePreparationProgress }>
  | Readonly<{ phase: 'ready'; estimatedBytes: number }>
  | Readonly<{ phase: 'error'; message: string }>

const LARGE_PACKAGE_BYTES = 10_000_000

export function OfflinePreparation({ disabled = false, requestKey, createRequest, onConfigurationChange }: Readonly<{
  disabled?: boolean
  requestKey: string
  createRequest: () => Promise<OfflinePreparationRequest>
  onConfigurationChange?: () => void
}>) {
  const [storedState, setStoredState] = useState<Readonly<{ requestKey: string; value: PreparationState }>>({
    requestKey,
    value: { phase: 'idle' },
  })
  const state = storedState.requestKey === requestKey ? storedState.value : { phase: 'idle' } as const
  const setState = (value: PreparationState) => setStoredState({ requestKey, value })
  const abortRef = useRef<AbortController | null>(null)
  const requestVersionRef = useRef(0)
  const previousRequestKeyRef = useRef(requestKey)

  useEffect(() => {
    if (previousRequestKeyRef.current === requestKey) return
    onConfigurationChange?.()
    previousRequestKeyRef.current = requestKey
    requestVersionRef.current += 1
    abortRef.current?.abort()
    abortRef.current = null
  }, [onConfigurationChange, requestKey])

  useEffect(() => () => abortRef.current?.abort(), [])

  const requestPreparation = async () => {
    const requestVersion = requestVersionRef.current
    setState({ phase: 'checking' })
    try {
      const request = await createRequest()
      if (requestVersion !== requestVersionRef.current) return
      if (request.estimatedBytes > LARGE_PACKAGE_BYTES) {
        setState({ phase: 'confirm', request })
        return
      }
      await run(request)
    } catch (error) {
      if (requestVersion !== requestVersionRef.current) return
      setState({ phase: 'error', message: error instanceof Error ? error.message : 'Não foi possível preparar a partida.' })
    }
  }

  const run = async (request: OfflinePreparationRequest) => {
    const controller = new AbortController()
    abortRef.current = controller
    setState({ phase: 'preparing', progress: { completed: 0, total: 1, transferredBytes: 0, storedBytes: 0 } })
    try {
      await request.run(controller.signal, (progress) => setState({ phase: 'preparing', progress }))
      setState({ phase: 'ready', estimatedBytes: request.estimatedBytes })
    } catch (error) {
      if (controller.signal.aborted) setState({ phase: 'idle' })
      else setState({ phase: 'error', message: error instanceof Error ? error.message : 'Não foi possível preparar a partida.' })
    } finally {
      abortRef.current = null
    }
  }

  return <div className={styles.panel} data-phase={state.phase}>
    {state.phase === 'idle' ? <button
      className={styles.prepareButton}
      disabled={disabled}
      onClick={requestPreparation}
      type="button"
    >Preparar partida offline <span aria-hidden="true">↓</span></button> : null}

    {state.phase === 'checking' ? <p className={styles.ready} role="status">Verificando espaço e conexão…</p> : null}

    {state.phase === 'confirm' ? <div className={styles.confirm} role="alert">
      <p>Este pacote usa cerca de <strong>{formatBytes(state.request.estimatedBytes)}</strong>.</p>
      <div><button type="button" onClick={() => void run(state.request)}>Continuar</button><button type="button" onClick={() => setState({ phase: 'idle' })}>Cancelar</button></div>
    </div> : null}

    {state.phase === 'preparing' ? <div className={styles.progress} role="status" aria-live="polite">
      <span>Guardando a rota… {state.progress.completed}/{state.progress.total}</span>
      <progress max={Math.max(1, state.progress.total)} value={state.progress.completed} />
      <small>{formatBytes(state.progress.transferredBytes)} transferidos · {formatBytes(state.progress.storedBytes)} guardados</small>
      <button type="button" onClick={() => abortRef.current?.abort()}>Cancelar</button>
    </div> : null}

    {state.phase === 'ready' ? <p className={styles.ready} role="status">✓ Pronto para jogar offline · cerca de {formatBytes(state.estimatedBytes)}</p> : null}

    {state.phase === 'error' ? <div className={styles.error} role="alert">
      <span>{state.message}</span>
      <button type="button" onClick={() => setState({ phase: 'idle' })}>Tentar novamente</button>
    </div> : null}
  </div>
}

function formatBytes(bytes: number): string {
  if (bytes < 1_000_000) return `${Math.max(1, Math.round(bytes / 1_000))} kB`
  return `${(bytes / 1_000_000).toFixed(1).replace('.', ',')} MB`
}

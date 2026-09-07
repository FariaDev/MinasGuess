import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = Readonly<{ children: ReactNode }>
type State = Readonly<{ hasError: boolean }>

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('MinasGuess render error', error, info.componentStack)
  }

  private reload = () => {
    window.location.reload()
  }

  private goHome = () => {
    window.location.assign('?screen=home')
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <main
        style={{
          minHeight: '100dvh',
          display: 'grid',
          placeContent: 'center',
          gap: '1rem',
          padding: '1.5rem',
          background: '#f4efe4',
          color: '#1a2e1f',
          fontFamily: 'system-ui, sans-serif',
          textAlign: 'center',
        }}
      >
        <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Algo deu errado nesta página</h1>
        <p style={{ margin: 0, maxWidth: '28rem', lineHeight: 1.45 }}>
          O jogo encontrou um erro inesperado. Tente recarregar ou volte para a Home. Os dados que o navegador conseguiu salvar serão mantidos.
        </p>
        <button
          type="button"
          onClick={this.reload}
          style={{
            justifySelf: 'center',
            minHeight: '2.75rem',
            padding: '0.6rem 1.25rem',
            border: '0',
            borderRadius: '999px',
            background: '#24382f',
            color: '#f6f3ec',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Recarregar a página
        </button>
        <button
          type="button"
          onClick={this.goHome}
          style={{
            justifySelf: 'center',
            minHeight: '2.75rem',
            padding: '0.6rem 1.25rem',
            border: '2px solid #24382f',
            borderRadius: '999px',
            background: 'transparent',
            color: '#24382f',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Voltar para a Home
        </button>
      </main>
    )
  }
}

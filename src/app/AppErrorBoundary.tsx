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
          O jogo encontrou um erro inesperado. Recarregar costuma resolver; se continuar, limpe o cache deste site.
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
            background: '#0d4930',
            color: '#f4efe4',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Recarregar a página
        </button>
      </main>
    )
  }
}

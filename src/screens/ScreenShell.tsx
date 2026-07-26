import type { ReactNode } from 'react'
import styles from '../app/App.module.css'
import { BrandMonogram, BrandWordmark } from '../brand/Brand'
import type { ScreenName } from './types'

export function ScreenShell({ screen, onHome, children }: Readonly<{
  screen: ScreenName
  onHome: () => void
  children: ReactNode
}>) {
  return <main className={styles.appShell} data-screen={screen}>
    {screen === 'credits' ? <header className={styles.siteHeader}>
      <button className={styles.wordmark} onClick={onHome} aria-label="Ir para Home do MinasGuess">
        <BrandMonogram className={styles.wordmarkMonogram} /><BrandWordmark />
      </button>
    </header> : null}
    {children}
  </main>
}

export type { ScreenName }

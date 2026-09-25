import { useEffect, useRef } from 'react'
import { STORY } from '../content/story'
import styles from './Story.module.css'

/**
 * Public origin screen of the game.
 *
 * It stands apart from a match and has its own route (`?screen=historia`): the
 * Home keeps a short invitation and this screen carries the only long copy
 * about the project, so the landing does not pay for the same text twice.
 */
export function Story({ onBack, onCredits }: Readonly<{
  onBack: () => void
  onCredits?: () => void
}>) {
  const titleRef = useRef<HTMLHeadingElement>(null)

  // Route-level screen: the heading takes the focus, so keyboard and screen
  // reader users land on the new content instead of the start of the document.
  useEffect(() => { titleRef.current?.focus() }, [])

  return <section className={styles.story} aria-labelledby="story-title" data-testid="story-screen">
    <header className={styles.masthead}>
      <div>
        <p className={styles.eyebrow}>{STORY.eyebrow}</p>
        <h1 id="story-title" ref={titleRef} tabIndex={-1}>{STORY.title}</h1>
      </div>
      <p className={styles.standfirst}>{STORY.standfirst}</p>
    </header>

    <div className={styles.origin} data-testid="story-origin">
      {STORY.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
    </div>

    <section className={styles.project} aria-labelledby="story-project-title">
      <h2 id="story-project-title">{STORY.projectTitle}</h2>
      <ul className={styles.projectList} data-testid="story-project-list">
        {STORY.projectItems.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </section>

    <div className={styles.actions}>
      <button className={styles.backButton} onClick={onBack} type="button">Voltar</button>
      {onCredits ? <button className={styles.textButton} onClick={onCredits} type="button">{STORY.creditsLabel}</button> : null}
    </div>
  </section>
}

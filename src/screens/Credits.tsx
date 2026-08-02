import attributionBundleJson from '../content/generated/attributions.json'
import { attributionBundleSchema } from '../content/schema'
import styles from './Credits.module.css'

const attributionBundle = attributionBundleSchema.parse(attributionBundleJson)
const attributions = attributionBundle.attributions
const attributionRequiredCount = attributions.filter((record) => record.license.attributionRequired).length
const attributionNotRequiredCount = attributions.length - attributionRequiredCount
const attributionLabel = attributions.length === 1 ? 'registro' : 'registros'
const attributionNotRequiredLabel = attributionNotRequiredCount === 1 ? 'registro' : 'registros'
const licenseCounts = Array.from(attributions.reduce((counts, record) => {
  counts.set(record.license.name, (counts.get(record.license.name) ?? 0) + 1)
  return counts
}, new Map<string, number>())).sort(([first], [second]) => first.localeCompare(second))

export function Credits({ onBack }: Readonly<{ onBack: () => void }>) {
  return <section className={styles.credits} aria-labelledby="credits-title">
    <header className={styles.masthead}>
      <div>
        <p className={styles.eyebrow}>MinasGuess · colofão</p>
        <h1 id="credits-title">Créditos</h1>
      </div>
      <p className={styles.standfirst}>Um jogo sobre cidades do Sul de Minas, feito para olhar de novo para lugares que já estavam no caminho.</p>
    </header>

    <div className={styles.colophonGrid}>
      <section className={styles.creditBlock} aria-labelledby="credit-team-title">
        <div>
          <p className={styles.sectionEyebrow}>Equipe</p>
          <h2 id="credit-team-title">Quem construiu a rota.</h2>
        </div>
        <dl className={styles.teamList}>
          <div><dt>Lucas</dt><dd>Programação e design</dd></div>
          <div><dt>Pablo</dt><dd>Design</dd></div>
          <div><dt>Maria Clara</dt><dd>Apoio no design</dd></div>
          <div><dt>Matheus</dt><dd>Imagens, dicas e conteúdo</dd></div>
        </dl>
        <dl className={styles.tools}>
          <dt>Contexto e ferramentas</dt>
          <dd>FETIN · INATEL</dd>
          <dd>Mascotes FETIN · uso autorizado pela equipe da FETIN</dd>
          <dd>Construct 3 · OpenAI/Codex · FFmpeg · edição de imagens</dd>
        </dl>
      </section>

      <section className={styles.sourceBlock} aria-labelledby="credit-sources-title">
        <div>
          <p className={styles.sectionEyebrow}>Imagens</p>
          <h2 id="credit-sources-title">Autoria e licenças, sem atalho.</h2>
        </div>
        <p>As fotografias não são apresentadas como autoria da equipe. Cada registro abaixo preserva o autor, o título, a fonte e a licença declarados no banco gerado do projeto.</p>
        <ul className={styles.sourceSummary} aria-label="Resumo dos registros de imagem">
          <li><strong>{attributions.length}</strong><span>imagens registradas</span></li>
          <li><strong>{new Set(attributions.map((record) => record.cityId)).size}</strong><span>cidades retratadas</span></li>
          <li><strong>{attributionRequiredCount}</strong><span>pedem atribuição</span></li>
        </ul>
        <p className={styles.licenseNote}>Há {attributionNotRequiredCount} {attributionNotRequiredLabel} sem exigência de atribuição; os demais indicam atribuição exigida pela licença correspondente.</p>
        <details className={styles.sourceDetails}>
          <summary>Ver os {attributions.length} {attributionLabel} individuais</summary>
          <ul className={styles.sourceList}>
            {attributions.map((record) => <li className={styles.sourceItem} key={record.id}>
              <strong>{record.city}</strong>
              <span>{record.author} · {record.license.name}</span>
              <small>{record.title}</small>
              <a href={record.sourceUrl} target="_blank" rel="noreferrer">Abrir fonte registrada</a>
            </li>)}
          </ul>
        </details>
        <ul className={styles.routeFacts} aria-label="Licenças presentes nos registros">
          {licenseCounts.map(([license, count]) => <li key={license}>{license} · {count}</li>)}
        </ul>
      </section>
    </div>

    <div className={styles.actions}>
      <button className={styles.textButton} onClick={onBack}>Voltar para Home</button>
    </div>
  </section>
}

import attributionBundleJson from '../content/generated/attributions.json'
import { attributionBundleSchema } from '../content/schema'
import { CONTACT_EMAIL, contactMailto } from '../util/external-links'
import styles from './Credits.module.css'

const attributionBundle = attributionBundleSchema.parse(attributionBundleJson)
const attributions = attributionBundle.attributions
const attributionRequiredCount = attributions.filter((record) => record.license.attributionRequired).length
const attributionLabel = attributions.length === 1 ? 'registro' : 'registros'
const licenseCounts = Array.from(attributions.reduce((counts, record) => {
  counts.set(record.license.name, (counts.get(record.license.name) ?? 0) + 1)
  return counts
}, new Map<string, number>())).sort(([first], [second]) => first.localeCompare(second))

export function Credits({ onBack }: Readonly<{ onBack: () => void }>) {
  return <section className={styles.credits} aria-labelledby="credits-title">
    <header className={styles.masthead}>
      <div>
        <p className={styles.eyebrow}>MinasGuess</p>
        <h1 id="credits-title">Créditos</h1>
      </div>
      <p className={styles.standfirst}>Jogo sobre cidades do Sul de Minas, feito no contexto FETIN/INATEL — para olhar de novo para lugares que já estavam no caminho.</p>
    </header>

    <div className={styles.colophonGrid}>
      <section className={styles.creditBlock} aria-labelledby="credit-team-title">
        <div>
          <p className={styles.sectionEyebrow}>Equipe</p>
          <h2 id="credit-team-title">Quem construiu a rota.</h2>
        </div>
        <dl className={styles.teamList}>
          <div><dt>Maria Clara</dt><dd>Idealizadora e apoio no design</dd></div>
          <div><dt>Lucas</dt><dd>Programação e design</dd></div>
          <div><dt>Pablo</dt><dd>Design</dd></div>
          <div><dt>Matheus</dt><dd>Imagens, dicas e conteúdo</dd></div>
        </dl>
        <div className={styles.tools}>
          <p className={styles.toolsTitle}>Protótipo e ferramentas</p>
          <dl className={styles.toolList}>
            <div>
              <dt>FETIN · INATEL</dt>
              <dd>Contexto do projeto e do evento</dd>
            </div>
            <div>
              <dt>Mascotes FETIN</dt>
              <dd>Uso autorizado pela equipe da FETIN</dd>
            </div>
            <div>
              <dt>Construct 3</dt>
              <dd>Primeiro protótipo e versão do jogo</dd>
            </div>
            <div>
              <dt>OpenAI/Codex</dt>
              <dd>Auxílio na programação</dd>
            </div>
            <div>
              <dt>SpaceXAI/Grok Build</dt>
              <dd>Auxílio na programação</dd>
            </div>
            <div>
              <dt>FFmpeg</dt>
              <dd>Adaptações nos efeitos sonoros</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className={styles.sourceBlock} aria-labelledby="credit-sources-title">
        <div>
          <p className={styles.sectionEyebrow}>Imagens</p>
          <h2 id="credit-sources-title">Autoria e licenças, sem atalho.</h2>
        </div>
        <p className={styles.sourceLead}>As fotos não são da equipe. Autor, título, fonte, licença e alterações vêm do banco gerado do projeto.</p>
        <ul className={styles.sourceSummary} aria-label="Resumo dos registros de imagem">
          <li><strong>{attributions.length}</strong><span>imagens registradas</span></li>
          <li><strong>{new Set(attributions.map((record) => record.cityId)).size}</strong><span>cidades retratadas</span></li>
          <li><strong>{attributionRequiredCount}</strong><span>pedem atribuição</span></li>
        </ul>
        <details className={styles.sourceDetails}>
          <summary>Ver os {attributions.length} {attributionLabel} individuais</summary>
          <ul className={styles.sourceList}>
            {attributions.map((record) => <li className={styles.sourceItem} key={record.id}>
              <strong>{record.city}</strong>
              <span>{record.author} · {record.license.name}</span>
              <small>{record.title}</small>
              <small>Alterações: {record.processing}</small>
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
      <a
        className={styles.contactLink}
        data-testid="credits-contact"
        href={contactMailto()}
      >
        Entre em contato
        <small>{CONTACT_EMAIL}</small>
      </a>
    </div>
  </section>
}

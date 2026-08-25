import { useState } from 'react'
import { requireAttributionBundle, testAttributionBundle } from '../content/attribution-loader'
import type { AttributionBundle } from '../content/schema'
import { CONTACT_EMAIL, contactMailto } from '../util/external-links'
import styles from './Credits.module.css'

type AttributionRecord = AttributionBundle['attributions'][number]

function normalizedSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .trim()
}

export function Credits({ onBack, attributionBundle: attributionBundleProp = testAttributionBundle }: Readonly<{
  onBack: () => void
  attributionBundle?: AttributionBundle | null
}>) {
  const attributionBundle = requireAttributionBundle(attributionBundleProp)
  const attributions = attributionBundle.attributions
  const attributionRequiredCount = attributions.filter((record) => record.license.attributionRequired).length
  const attributionLabel = attributions.length === 1 ? 'registro' : 'registros'
  const licenseCounts = Array.from(attributions.reduce((counts, record) => {
    counts.set(record.license.name, (counts.get(record.license.name) ?? 0) + 1)
    return counts
  }, new Map<string, number>())).sort(([first], [second]) => first.localeCompare(second))
  const [sourceQuery, setSourceQuery] = useState('')
  const query = normalizedSearch(sourceQuery)
  const visibleAttributions = query
    ? attributions.filter((record) => normalizedSearch([
        record.city,
        record.landmark,
        record.author,
        record.title,
        record.license.name,
      ].join(' ')).includes(query))
    : attributions
  const sourceGroups = Array.from(visibleAttributions.reduce((groups, record) => {
    const group = groups.get(record.cityId)
    if (group) group.records.push(record)
    else groups.set(record.cityId, { city: record.city, cityId: record.cityId, records: [record] })
    return groups
  }, new Map<string, { city: string; cityId: string; records: AttributionRecord[] }>()).values())

  return <section className={styles.credits} aria-labelledby="credits-title">
    <header className={styles.masthead}>
      <h1 id="credits-title">Créditos</h1>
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
              <dd>Primeiro protótipo, hoje arquivado</dd>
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
          <div className={styles.sourceBrowser} data-testid="credits-source-browser">
            <div className={styles.sourceTools}>
              <label htmlFor="credits-source-search">Buscar cidade ou autor</label>
              <div className={styles.sourceSearchRow}>
                <input
                  id="credits-source-search"
                  onChange={(event) => setSourceQuery(event.currentTarget.value)}
                  placeholder="Ex.: Lavras ou Paulo JC Nogueira"
                  type="search"
                  value={sourceQuery}
                />
                {sourceQuery ? <button onClick={() => setSourceQuery('')} type="button">Limpar</button> : null}
              </div>
              <p aria-live="polite" className={styles.sourceResultCount} role="status">
                {visibleAttributions.length} de {attributions.length} registros
              </p>
            </div>
            {sourceGroups.length > 0 ? <ul className={styles.sourceCityList} data-testid="credits-source-results">
              {sourceGroups.map((group) => <li className={styles.sourceCityGroup} data-source-city={group.cityId} key={group.cityId}>
                <h3>{group.city}</h3>
                <ul className={styles.sourceList}>
                  {group.records.map((record) => <li className={styles.sourceItem} data-source-record={record.id} key={record.id}>
                    <strong>{record.landmark}</strong>
                    <span>{record.author} · {record.license.name}</span>
                    <small>{record.title}</small>
                    <small>Alterações: {record.processing}</small>
                    <a
                      aria-label={`Abrir fonte de ${record.landmark}, ${record.city}`}
                      href={record.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >Abrir fonte registrada</a>
                  </li>)}
                </ul>
              </li>)}
            </ul> : <p className={styles.sourceEmpty}>Nenhum registro encontrado para “{sourceQuery}”.</p>}
          </div>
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
        Reportar crédito ou licença
        <small>{CONTACT_EMAIL}</small>
      </a>
    </div>
  </section>
}

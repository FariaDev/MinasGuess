# Audit: design system / visual

Data: 2026-08-05 · Branch: `feature/post-beta-brainstorm` · Audit read-only (nenhum arquivo de produto foi alterado)
Escopo: `src/design-system/`, `src/brand/`, `src/screens/*.module.css`, `src/styles/global.css`, integrações mascote/curiosidade/aviso de coleção.
Referências de valor: tokens em `src/design-system/tokens.css` (oklch; folha L≈0.475, ink L≈0.315, papel L≈0.972, calcário L≈0.925, mata L≈0.360).

## Resumo executivo

O sistema de tokens é o ponto mais forte do projeto: fonte única, cores em oklch, sem hex fora de `AppErrorBoundary`/`ImageViewer`, e os primitivos (`ActionButton`, `AnswerOption`, `ClueFrame`, `FeedbackPanel`) são completos em estados de interação. O problema não é o sistema — é o **desvio dele**: as telas Competition (Setup/Handoff/Summary), Home e Collection re-implementam botões, cartões e selos à mão, e os valores já divergem entre si (5 raios de CTA, 3 alturas, 3 famílias de sombra, 5 tamanhos de rótulo). O fluxo Competition é o pior caso: cada tela tem sua própria linguagem de CTA e cartão. Não há violação clara do congelamento da beta (Maps/backend/contas não foram tocados), mas há um **acidente real de regressão de contraste**: `folha`-verde sobre creme/calcário ≈ 3,1:1 é usado como texto de corpo em quase todas as telas, e o `travelStamp` do Result coloca `folha` sobre superfície escura (≈ 1,8:1). Contraste não é coberto pelos testes (axe roda com `color-contrast` desabilitado em `tests/e2e/accessibility.spec.ts`), então isso passou despercebido.

## Achados

### P0

Nenhum defeito que torne uma tela inutilizável. O mais próximo de P0 é a colisão de z-index do Aviso de Coleção com a hint-sheet do Quiz e o desaparecimento visual de Fetimons atrás da bolha de curiosidade (ambos P1).

### P1

**1. Texto de corpo em `folha` sobre superfícies claras — falha de AA em massa**
- Onde: `--color-folha: oklch(0.475 0.078 158)` sobre `--color-papel`/`--color-limestone` (L 0.97/0.93) ≈ 3,1:1. Usado em corpo 0.75–0.95rem em: `CompetitionSetup.module.css` `.intro p`/`.hint`/`.summary` (0.88rem/750), `CompetitionHandoff.module.css` `.tip` (0.95rem/400) e `.pass` (0.95rem/750), `Quiz.module.css` `.modeNote`/`.hintSummary`/`.neutralStatus` (0.875rem), `Home.module.css` `.heroCopy > p`, `.timelineCopy p`, `.modeSummary`, `.modeFacts`, `Result.module.css` `.rankCopy small`/`.discoveryCopy small` (0.875rem), `Collection.module.css` `.description` (0.95–1.05rem), `CollectionNotice.module.css` `.notice p` (0.9rem/650).
- Problema: 3,1:1 é abaixo de AA (4,5:1) para texto pequeno em todas essas telas. É o padrão dominante de texto secundário do app.
- Repro: qualquer tela com texto secundário (Home, Quiz, Result, Collection, toasts). O axe de CI não pega (`disableRules(['color-contrast'])`).
- Sugestão: rebaixar o papel de `folha` para **título/ênfase grande** e usar `ink` (ou `ink` a ~80%) para texto secundário de corpo; ou escurecer o token `folha` (ex.: L≈0.42) e revalidar os pares. Decisão de paleta — requer aval de Lucas, fora do "beta freeze" visual.

**2. Texto `folha` sobre superfície escura no travelStamp do Result — ≈ 1,8:1**
- Onde: `Result.module.css:572-573` `.stampWrap :global([data-testid="travel-stamp"] p), .stampWrap :global([data-testid="travel-stamp"] small) { color: var(--result-green); }` sobre o fundo escuro do carimbo (`Primitives.module.css:112` `.travelStamp { background: var(--color-noite) }`).
- Problema: `folha` (L≈0.475) sobre `noite` (L≈0.315) ≈ 1,8:1 — o progresso do carimbo é ilegível em telas com contraste baixo. Único par realmente quebrado (não apenas abaixo de AA).
- Repro: Result com carimbo de viagem na coluna direita.
- Sugestão: no carimbo escuro, usar `var(--result-sun)` (como o selo) ou `var(--result-cream)` para `small`/`p`; manter `folha` só para os destaques em `strong`.

**3. Colisão de z-index: Aviso de Coleção sobre a hint-sheet mobile e Fetimon sob a bolha**
- Onde: `CollectionNotice.module.css:13-16` `position: fixed; z-index: 400; right/bottom: max(1rem, env(...))`; `Quiz.module.css:942` hint-sheet `z-index:100` (fixed no mobile); `FetimonSpot.module.css` `.spot { z-index: 3 }` e `Quiz.module.css:336-347` `.photoCuriosity { z-index: 5 }` dentro do `clue-media`.
- Problema: (a) no mobile o toast (z 400) cobre o topo da hint-sheet (z 100) — incluindo o fechamento; (b) um Fetimon ainda não descoberto pode spawnar em `left 8–82% / top 12–72%` (`fetimon-spawn.ts` `SAFE_LEFT/SAFE_TOP`) e ficar sob a bolha de curiosidade (z 5) — a bolha é `pointer-events:none`, o spot continua clicável, mas o Fetimon some visualmente; (c) no desktop ≥62rem, `.photoCuriosity { max-width: min(60%, 34rem) }` ancorado no canto inferior direito pode tocar o toast de 24rem no mesmo canto.
- Repro: jogar no mobile e acertar uma pergunta enquanto o hint sheet está aberto, ou encontrar um Fetimon que apareça atrás da bolha.
- Sugestão: subir o hint-sheet mobile para `z-index: 450+` (acima do toast), ou reposicionar o toast (canto inferior esquerdo) no mobile; mover a bolha/`.photoCuriosity` para `z-index: 4` e o spot para `z-index: 6`, ou deslocar a área segura de spawn do Fetimon para fora da região da bolha.

### P2

**4. Mascote com `clamp()` morto — `width: auto !important` neutraliza o dimensionamento fluido**
- Onde: `CuriositySpeech.module.css:20-21` `.mascot { inline-size: clamp(2.75rem, 7vw, 3.75rem); max-inline-size: 3.75rem; }` seguido de `:30-37` `.mascot, .mascot img { width: auto !important; max-inline-size: 100%; }`. O mesmo padrão em `Quiz.module.css:360-368` `.photoCuriositySpeech :global(picture) { inline-size: clamp(8rem, 28vw, 11rem) !important; max-inline-size: 11rem !important; width: auto !important; ... }` — a declaração `!important` **posterior** (`width:auto`) vence a anterior (`inline-size` = `width`), então o clamp é no-op e o tamanho renderizado vem de `max-inline-size` + largura intrínseca da arte (canto = 362px).
- Problema: dimensões frágeis e dependentes da largura intrínseca do PNG; qualquer contêiner mais estreito que a arte muda o tamanho renderizado de forma imprevisível. Comentário do código ("Never inherit clue-photo cover rules") sugere que o guard é defensivo demais.
- Repro: qualquer tela com CuriositySpeech (o Quiz é o único consumidor real); redimensionar a janela e observar o salto do mascote.
- Sugestão: remover o `!important` e escopar a proteção com `:not`/`all: revert` seletivo, ou definir o tamanho apenas via `max-inline-size` e `aspect-ratio` explícito, sem `inline-size` conflitante.

**5. Três dialetos de easing/motion e cobertura inconsistente de `prefers-reduced-motion`**
- Onde: token `--ease-out: cubic-bezier(0.23,1,0.32,1)` usado por `CollectionNotice.module.css:28` e `ResultReveal.module.css:1-17`; mas `Quiz.module.css:344,650,681,723,952` e `Result.module.css:1-4` usam `ease-out` puro. Entradas: 120ms (curiosidade/feedback) → 160ms (hint sheet, Fetimon) → 180ms (Result, scrim) → 200ms (notice) → 220ms (reveal). Reduced-motion: `CuriositySpeech.module.css:124-128` tem um `.root { animation: none }` vestigial (não há animação base para desabilitar), e o Quiz não tem bloco reduced-motion para `feedback-reveal`/`sheet-enter` — mas `Result`, `ResultReveal`, `CollectionNotice` e `FetimonSpot` têm.
- Problema: mesma família de movimento com curvas e durações diferentes por superfície; usuários com reduced-motion ainda recebem animação no Quiz.
- Sugestão: padronizar entradas em `--motion-state` (180ms) + `--ease-out`, e mover os keyframes do Quiz para o bloco reduced-motion como nas outras telas.

**6. Aviso de Coleção com token de texto mais fraco que a bolha de curiosidade**
- Onde: `CollectionNotice.module.css:59-66` `.notice p { color: var(--color-folha) }` sobre `var(--color-limestone)` (≈3,1:1, falha AA), enquanto `CuriositySpeech.module.css:95-102` `.body { color: var(--color-ink) }` sobre bolha clara. Título `.notice strong` usa `--color-mata` (≈4:1 borderline) e a família **"Londrina Solid"** com `font-weight:400` — família nova não declarada nos tokens (tokens listam DM Sans/Teachers/Inter; `global.css` carrega Londrina 400+900, mas `--font-display` = Teachers).
- Problema: o toast carrega a informação mais importante (desbloqueio) com o texto de menor contraste das três superfícies de fala; tipografia de título fora do sistema de fontes.
- Sugestão: trocar `p` para `--color-ink`; título para `var(--font-display)` (Teachers) ou registrar Londrina como token explícito; revalidar o par mata/limestone.

**7. `tonequiet` do ActionButton e `AnswerOption` base dependem de superfície escura sem superfície própria**
- Onde: `Primitives.module.css:39` `.tonequiet { background: transparent; border-color: oklch(0.980 0.022 87.149 / 0.64); color: var(--color-papel) }` (texto quase-branco sobre fundo transparente) e `:41` `.answerOption { background: var(--color-chalk-faint); color: var(--color-papel) }` (chalk-faint = papel 8% alfa). O `AnswerOption` renderiza apenas no Quiz (`Quiz.tsx:295`) sobre fundo escuro — funciona lá; `tonequiet` não é usado em lugar nenhum (`grep` por `tonequiet`/`tone="quiet"` só encontra a definição).
- Problema: primitivos não autossuficientes — qualquer uso futuro em superfície clara quebra invisivelmente (texto branco em fundo claro). Risco latente, não bug atual.
- Repro: usar `tonequiet` em um cartão claro.
- Sugestão: exigir superfície própria (ex.: fundo `color-mix(noite 92%)` interno) ou documentar a restrição de contexto; considerar uma variante clara explícita.

### P3

**8. CTAs dourados recriados à mão — 5 raios, 4 sombras, 3 alturas**
- Onde: `CompetitionSetup.module.css:277-294` `.cta` (18px, `5px 5px 0`, 56px, **fundo ink** — invertido); `CompetitionHandoff.module.css:118-132` `.cta` (16px, `5px 5px 0`, 52px); `CompetitionSummary.module.css:238-255` `.cta` (16px, `5px 5px 0`, 52px, borda 2px); `Home.module.css:91-102` `.primaryButton` (16px, `5px 5px 0`, 52px); `Home.module.css:206-218` `.modePlay` (16px, **`4px 4px 0`**, 52px, space-between); `Home.module.css:62-74` `.collectionButton` (999px ✓, `3px 3px 0`, 44px, 0.82rem); `Credits.module.css:107-115` `.textButton` (16px, `5px 5px 0`); `Collection.module.css:190-199` `.callToAction button` (16px, `5px 5px 0`, 52px). `ResultReveal.module.css:254` `.advance` (16px, 5px, 54px).
- Problema: o `ActionButton` (pill 999px, min 3rem, `--space-5` inline) não é usado em nenhuma dessas telas; o papel visual "CTA dourado" tem 5 raios/4 sombras/3 alturas e o CTA do Setup é **ink invertido** enquanto os outros são dourados — a ação primária muda de cor dentro do mesmo fluxo (Competition Setup → Handoff).
- Sugestão: extrair um `BrandCta` (ou variante `hardShadow` no `ActionButton`) com `border-radius:16px`, `5px 5px 0`, `min-height:52px` e reusar nas 8 telas; decidir se o CTA primário do Competition é dourado ou ink.

**9. `.modeStop` (Home) e `.card` (ModeSelection) são o mesmo cartão escrito duas vezes**
- Onde: `Home.module.css:164-173` vs `ModeSelection.module.css:114-130` — borda 3px, raio 28px, `8px 8px 0`, creme, transição 160-180ms. Já divergem: `.modeMarker` (Home:180-188, 3.1rem, 0.75rem/950) vs `.number` (ModeSelection:148-162, 3.15rem, 0.875rem/900); `.modeStopDisabled` vs `.cardDisabled` (`opacity .72` vs `.6`); `.modePlay` vs `.action`.
- Problema: dois caminhos de manutenção para o mesmo componente; a divergência de 0.05rem é a prova de que já dessincronizaram.
- Sugestão: extrair `ModeCard` em `src/design-system/` (com variantes disabled/competition) e consumir nas duas telas.

**10. `AnswerOption` re-estilizado por tela — marcador redondo vira quadrado no Quiz**
- Onde: `Primitives.module.css:55` `.answerMarker` (2rem, 50%, círculo) vs `Quiz.module.css:610-621` (2.15rem, **raio 10px**, Inter 900) e `Result.module.css:467-484` `.discoverySeal`/`ResultReveal.module.css:214-228` `.seal` (selos redondos) para os mesmos significados certo/errado.
- Problema: a mesma linguagem visual (marcador de resposta) tem três formas por tela; o override no Quiz quebra o contrato do primitivo.
- Sugestão: parametrizar `AnswerOption` com `markerShape?: 'round'|'square'` ou adotar uma forma única.

**11. Micro-rótulos (eyebrow/kicker/sectionLabel) em 5 tamanhos**
- Onde: `.matchLogTitle` 0.75rem (`CompetitionSummary.module.css:294`), `.timelineCopy strong` 0.75rem (`Home.module.css:150`), `.duelStats dt` 0.75rem (CompetitionSummary:235), `.matchHits` 0.75rem (:282), `.quiz-image-credit`/`.learnMoreLink` 0.75rem (`Quiz.module.css:182-200`), `.achievementIndex`/`.stampIndex` 0.8rem (`Collection.module.css:54-58`), `.eyebrow` (Handoff/Summary) 0.8rem, `.kicker`/`.routeLabel` 0.875rem (`Quiz.module.css:61-65`), `.eyebrow` (ModeSelection) 0.875rem, `.sectionLabel`/`.kicker` (Result) 0.875rem, `.eyebrow` (ResultReveal) 0.85rem, `.progressLabel` 0.78rem (ResultReveal:57-64).
- Problema: o token `--font-size-1`/`--font-size-caption` = 0.875rem só é usado por Quiz/ModeSelection/Result/Collection/Credits; os screens Competition e Home bypassam. O mesmo papel visual em 5 tamanhos.
- Sugestão: um primitivo `Eyebrow` (ou classe `label`) com 0.8rem/900/tracking-caps e substituir nas 9 telas.

**12. Selos circulares recriados à mão (4 versões)**
- Onde: `Collection.module.css:61-72,251-262` `.achievementSeal`/`.stampSeal` (2.4rem), `Result.module.css:467-484` `.discoverySeal` (2.25rem), `ResultReveal.module.css:214-228` `.seal` (2.65rem), `Primitives.module.css:114-128` `.travelStamp > span` (3.5rem) — todos com o mesmo comentário "Same round seal language" mas valores diferentes de tamanho/fonte (0.72–0.95rem).
- Problema: 4 selos, 4 tamanhos, 4 fontes; o primitivo `TravelStamp` só é usado no Result (e ainda assim re-estilizado via `.stampWrap`).
- Sugestão: um componente `Seal` com prop `size` e reusar nos quatro lugares.

**13. Faltam hover/active em elementos interativos de telas recentes**
- Onde: `CompetitionHandoff.module.css:118-132` `.cta` (sem hover/active); `CompetitionSummary.module.css:238-265` `.cta`/`.secondary` (sem hover/active); `CompetitionSetup.module.css:302` `.segmentBtn` e `.avatarChip` (sem hover/active — só estado `[data-active]`/`[data-taken]`); `Home.module.css:259+` `.clueSwitcher button` (sem hover/focus/active próprios — 44px); `Quiz.module.css:752-758` `.hintSheet button` (sem hover/active); `Result.module.css:1010` `.panelToggle` (sem hover/active); `Collection.module.css:~343` `.fetimonCard` (tabIndex=0, ring de focus **só** no breakpoint ≤42rem — no desktop não há focus-visible).
- Problema: telas Competition (as mais recentes) têm CTA primário sem feedback de hover; o `clueSwitcher` e o `panelToggle` são alvos de toque 44px sem affordance.
- Sugestão: adicionar hover/active seguindo o padrão existente (`translate/scale` + sombra encolhendo, como `Home.primaryButton`), e mover o ring de `.fetimonCard` para fora do media query.

**14. Micro-inconsistências de tokens**
- Onde: breakpoints hardcoded `42rem`/`43rem`/`48rem` em `Primitives.module.css:133,139`, `CollectionNotice.module.css:101`, `CuriositySpeech.module.css:104` (sem tokens de breakpoint); `CollectionNotice.module.css:72-73` `min-width/min-height: 44px` em px (vs `--size-touch-min: 2.75rem`); `CollectionNotice.module.css:24-27` `border: 3px solid var(--color-ink); border-radius: 18px; box-shadow: 6px 6px 0 var(--color-ink)` (não usa `--radius-*`/`--shadow-*`); `Primitives.module.css:39,70,74,91` oklch hardcoded (ex.: `oklch(0.766 0.104 83.077 / 0.48)`); `--shadow-border`, `--shadow-raised`, `--radius-control`, `--font-size-2`, `--size-touch`, `--measure-readable` definidos mas **nunca usados**.
- Problema: o sistema de tokens é forte, mas há tokens mortos e literais que deveriam virar tokens (breakpoints, tamanho do selo, `44px`).
- Sugestão: adicionar `--bp-*`/`--size-seal` e migrar os literais; limpar tokens não usados.

**15. Superfície da bolha não casa com a página/limestone**
- Onde: `CuriositySpeech.module.css:51` `background: color-mix(in oklch, var(--color-papel) 92%, var(--color-latao))` (opaca, mais clara que o calcário) sobre página `--color-limestone`; `CollectionNotice.module.css:25` `background: var(--color-limestone)` — as duas superfícies de fala usam famílias de token diferentes e nunca casam entre si; `ResultReveal.module.css` scrim usa `color-mix(papel 92%, limestone)` (mesmo padrão 92%).
- Problema: o balão destoa das superfícies calcário ao redor (Result card, Home, Quiz board) e do toast.
- Sugestão: alinhar o balão ao `--color-limestone` (ou definir um token `--surface-speech`) e ao toast.

## Inconsistências (tokens / componentes)

| Papel visual | Valor A | Valor B | Onde |
|---|---|---|---|
| CTA dourado | pill 999px, min 3rem | 16–18px, 44–56px, sombra 3–5px | `ActionButton` vs 8 telas (§8) |
| Cartão de modo | 28px, `8px 8px 0` | 28px, `8px 8px 0` (idêntico, escrito 2×) | `Home.modeStop` vs `ModeSelection.card` (§9) |
| Painel Competition | 28px `10px 10px 0` (Handoff/Summary) | 20px `6px 6px 0` (Setup `.playerCard`) | §9 |
| Marcador de resposta | círculo 2rem | quadrado 2.15px/10px (Quiz) | §10 |
| Selo | 2.25–3.5rem, 4 tamanhos | — | §12 |
| Eyebrow/kicker | 0.75 / 0.78 / 0.8 / 0.85 / 0.875rem | token é 0.875rem | §11 |
| Texto secundário | `folha` ≈3,1:1 (claro) / ≈1,8:1 (escuro) | `ink` ≈13:1 | §1, §2 |
| Easing | `ease-out` (Quiz/Result) | `--ease-out` bezier (notice/reveal) | §5 |
| Mascote | clamp 2.75–3.75rem (morto) | Quiz 8–12.5rem, Result 5.75–8rem, Home 3.5–16rem | §4 |

## O que parece sólido

- **Tokens**: fonte única, oklch, sem hex fora de `AppErrorBoundary`/`ImageViewer`; aliases e papéis semânticos bem nomeados.
- **Primitivos de interação**: `ActionButton`/`AnswerOption` têm hover, active, focus-visible (com halo dourado) e disabled — os únicos elementos com o ciclo completo de estados.
- **Reduced-motion** coberto em Result, ResultReveal, CollectionNotice, FetimonSpot (com timer encurtado no toast).
- **Mascote**: arte com fundo transparente, `pointer-events:none`/`user-select:none` consistente; comentário de intenção "Nudge past subpixel/border-radius" mostra cuidado deliberado no Quiz.
- **Testes**: `accessibility.spec.ts` roda axe em 6+ telas com regras estruturais A/AA (contraste é o único gap).
- **Foco de acessibilidade**: fallback global de focus em `global.css` + rings específicos por tela; `fetimonCard` focus no mobile; hints com `aria-live`/`role="status"` no toast.

## Fora de escopo observado

- **ImageViewer** (`src/screens/ImageViewer.module.css`): paleta escura própria (`#0b1512`, `#08100e`, `rgb(4 10 8 / 0.94)`) intencional e comentada — deliberadamente fora do token system; mantida como está (sem contraste AA em alguns rótulos do toolbar ≈4,8:1, mas é overlay dark de propósito).
- **AppErrorBoundary** (`src/app/AppErrorBoundary.tsx`): hex auto-contido e comentado — aceitável (tokens podem não carregar).
- **Confetti** (`Result.tsx:277`): inline `left`/`animationDelay`/`animationDuration` com partículas 3.1–4.1s — animação de celebração, fora do sistema de motion e ok.
- **Crash fallback e telas escuras de Quiz/Result** (`--quiz-ink`/`--result-ink` sobre foto): não são violações do freeze; são a linguagem aprovada.
- **Nota de design (não é bug)**: `--tracking-caps: 0.1em` não é usado em `Primitives.module.css:63` (usa `0.08em`); o `ActionButton` não muda de cor no hover (só levanta + sombra) — pode parecer inerte para o CTA dourado; `tonequiet` sem consumidor.

Nota: o arquivo `/tmp/minasguess-audits/2026-08-05/03-design.md` não pôde ser gravado porque estou em plan mode (somente leitura). O relatório completo está acima; se quiser que eu persista o arquivo, saia do plan mode (Shift+Tab) e me peça para gravá-lo.

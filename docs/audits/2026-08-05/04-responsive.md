# Audit: responsividade / layout CSS

Data: 2026-08-05 · Repo: `/Users/would/Documents/MinasGuess-postbeta`
Método: leitura de CSS modules + TSX shell + specs e2e de intenção. Sem browser real.
Escopo: `src/app/App.module.css`, `src/screens/*.module.css`, `src/design-system/*.module.css`, `tests/e2e/mobile-experience.spec.ts`, `phase-9-polish.spec.ts`, `accessibility.spec.ts`, `cross-browser.spec.ts`, `playwright.config.ts`.

## Resumo executivo

O app está **em boa forma geral**: o shell aplica `overflow-x: clip` + safe-area, o Quiz quebra corretamente para scroll de página no mobile, Home/Collection usam trilhos nativos com snap, Result/Collection/Quiz/Home têm media queries sólidas e os testes e2e mobile já travam overflow horizontal, altura da foto, sticky header, targets ≥44px e alturas máximas de página. Os tokens usam `rem` (zoom-friendly).

Os problemas reais concentram-se em **4 pontos**:

1. **CompetitionHandoff e CompetitionSummary presos em `height: 100dvh` + `overflow: hidden`** — a única tela com nested scroll de verdade no app (o painel `max-height: 100%; overflow-y: auto` do Summary rola por dentro, com header fixo). Em viewports baixas (360×640, 375×667) ou com barra de endereço dinâmica, conteúdo é cortado sem scroll de página.
2. **Fontes de 11px em controles do quiz mobile** (`0.6875rem` no crédito/expand) — abaixo do limiar confortável; os `min-height: 44px` cobrem o target, mas a legibilidade fica marginal.
3. **Home `.page` com `width: 100vw` + margem negativa** — padrão frágil com scrollbar desktop e barra de endereço iOS (mitigado pelo `overflow-x: clip` do shell).
4. **Gaps de breakpoint**: 320px (Home hero, Quiz pergunta, Result historySelector), tablet 768–1024 (ModeSelection intro/grid) e 360×640 (CompetitionSetup footer sticky).

Nada catastrófico: sem overflow horizontal generalizado, sem target <44px nos caminhos principais.

## Achados

### P0 — Nenhum defeito crítico de responsividade encontrado.

### P1

#### 1. CompetitionHandoff / CompetitionSummary: `height: 100dvh` + `overflow: hidden` + painel com nested scroll
- **Onde**: `src/screens/CompetitionHandoff.module.css` `.screen` (linhas 8–18: `height: 100dvh; overflow: hidden`); `src/screens/CompetitionSummary.module.css` `.screen` (8–19: `height: 100dvh; overflow: hidden`) e `.panel` (52–67: `max-height: 100%; overflow-y: auto`).
- **Problema**: `.screen` fixa a altura da viewport; com header + safe-area + paddings, o painel rola internamente em `~100dvh - header - padding`. Em 360×640 / 375×667 e em qualquer navegador com barra de endereço (dvh pequeno), conteúdo é cortado **sem scroll de página**. O Handoff nem tem `.panel` com overflow — o mesmo `height` fixo corta conteúdo em telas baixas.
- **Viewports afetadas**: 320–375 × 640–740, landscape de tablets, qualquer viewport baixa.
- **Sugestão**: seguir o padrão do Quiz (`App.module.css`): em `max-width: 42rem` (e/ou `max-height: 45rem`) trocar para `min-height: 100dvh; height: auto; overflow: visible` e `.panel { overflow: visible; max-height: none; }` — o page-scroll assume. No desktop baixo, `height: auto; overflow-y: auto` como o ModeSelection faz.

#### 2. Quiz mobile: controles da foto em 11px
- **Onde**: `src/screens/Quiz.module.css` `@media (max-width: 42rem)`: `.photoCaption [data-testid="quiz-image-credit"] { font-size: 0.6875rem; }` (871), `.expandImageButton { font-size: 0.6875rem; }` (875), `.learnMoreLink { font-size: 0.75rem; }` (874).
- **Problema**: 11px é abaixo do mínimo confortável; como são links/botões (não inputs), o iOS zoom-on-focus não dispara — o risco real é legibilidade/tap. Em 360px o crédito + "Saber mais" ficam apertados; `text-overflow: ellipsis` é o único alívio.
- **Viewports afetadas**: 320–375.
- **Sugestão**: piso de 0.75rem (12px) no crédito/expand; manter `min-height: 44px`.

### P2

#### 3. Home `.page` com `width: 100vw` + `margin: calc(50% - 50vw)`
- **Onde**: `src/screens/Home.module.css` `.page` (9–11), combinado com `overflow-x: clip` no shell (`App.module.css` linha 3).
- **Problema**: o truque full-bleed com `100vw` vaza quando há scrollbar visível no desktop e no iOS (100vw inclui a área da barra de endereço). Mitigado pelo clip do shell e pelo spec `scrollWidth ≤ clientWidth`, mas frágil.
- **Viewports afetadas**: desktop com scrollbar; iOS Safari.
- **Sugestão**: `width: 100%; margin-inline: 0;` (o shell já é full-bleed) ou `margin-inline: calc(50% - 50dvw)`.

#### 4. ModeSelection no tablet (834×1112): intro 2 colunas estoura e grid `58dvh` comprime cards
- **Onde**: `src/screens/ModeSelection.module.css` `.intro` (64–71: `minmax(0, 1fr) minmax(18rem, 0.72fr)` + gap até 6rem) e `.grid` (102–112: `repeat(2, minmax(0, 1fr)); repeat(2, minmax(0, 1fr)); max-height: min(36rem, 58dvh)`).
- **Problema**: em 834px, col1 ~500 + col2 288 + gap ~120 = ~908px > largura útil ~750px → overflow horizontal silencioso, escondido pelo `overflow: hidden` do `.screen`. No grid, `58dvh` (~645px) com header+intro deixa ~160px/card → descrição + 3 facts + action podem cortar. O spec `expectNoDocumentOverflow` não cobre tablet.
- **Viewports afetadas**: 768–1024 (principalmente 834×1112 do `playwright.config.ts`).
- **Sugestão**: colapsar `.intro` para 1 coluna em `max-width: 62rem` (hoje só em 45rem) e dar `minmax(0, 1fr)`/`overflow-y: auto` no grid nessa faixa.

#### 5. Quiz mobile: pergunta em `clamp(2.35rem, 11vw, 3rem)` estoura em 320px
- **Onde**: `src/screens/Quiz.module.css` `@media (max-width: 42rem)` `.question` (910).
- **Problema**: em 320px são ~35px; com `text-wrap: balance` e nomes longos ("São João del-Rei"), a pergunta quebra em 3 linhas e empurra o board; o spec exige `clue-visual` ≥280px e o header sticky — a foto pode cair abaixo da dobra.
- **Viewports afetadas**: 320–360 × 640–740.
- **Sugestão**: em `max-width: 24rem`, `clamp(2rem, 10vw, 2.6rem)`.

#### 6. CompetitionSetup footer sticky no mobile
- **Onde**: `src/screens/CompetitionSetup.module.css` `.footer` (234–255) e `@media (max-width: 45rem)` (325–340): `width: calc(100% + 2 * max(1rem, 5vw)); margin-inline: calc(-1 * max(1rem, 5vw))`.
- **Problema**: em 320px, `100% + 32px` pode ultrapassar a viewport; o gradiente semi-transparente sobre o `margin-block-start: auto` pode encostar na última seção.
- **Viewports afetadas**: 320–375.
- **Sugestão**: `width: 100%; margin-inline: 0` no mobile (o `.screen` já tem padding) + fundo opaco.

#### 7. Result `.historySelector`: 6 colunas em 360px — alvo marginal
- **Onde**: `src/screens/Result.module.css` `.historySelector` (649–656) e mobile `min-height: 3.5rem` (1043).
- **Problema**: ~49px/coluna em 360px; span 32px + padding ainda tocável, mas apertado em 320px.
- **Sugestão**: em `max-width: 24rem`, 3 colunas × 2 linhas (como o `.facts` do ModeSelection).

#### 8. Home 320px: hero + mascote
- **Onde**: `src/screens/Home.module.css` `@media (max-width: 42rem)` `.heroActions` (675–681) e `.hero h1` (673).
- **Problema**: `clamp(2.9rem, 13vw, 3.6rem)` = ~41.6px em 320px → h1 em ~4 linhas; com `clueViewer` `clamp(17rem, 52svh, 21rem)`, a página cresce (o spec de 3800px cobre 360px, não 320px).
- **Sugestão**: em `max-width: 24rem`, `clamp(2.5rem, 11vw, 3rem)` e `clueViewer` `clamp(15rem, 48svh, 19rem)`.

### P3

#### 9. Grids `1fr` sem `minmax(0, 1fr)` em CompetitionSetup
- **Onde**: `src/screens/CompetitionSetup.module.css` `.segment` (110–114), `.players` (151–155), `.avatars` (184–188).
- **Problema**: conteúdo longo (nomes de jogadores/avatars) força o track a crescer → overflow horizontal em 320–375.
- **Sugestão**: padronizar `minmax(0, 1fr)` em todos os tracks `1fr`.

#### 10. Credits: `minmax(7–9rem, …)` em 320px
- **Onde**: `src/screens/Credits.module.css` `.teamList div` (102–108), `.toolList div` (147–153).
- **Problema**: `toolList` já quebra para 1 coluna em 42rem; `teamList` mantém 2 colunas com min 7rem em 320px — marginal, `dd` sem `min-width: 0` pode vazar.
- **Sugestão**: 1 coluna para `teamList div` em `max-width: 24rem`; `min-width: 0` nos tracks.

#### 11. Result: `min-height` fixos com zoom de texto
- **Onde**: `src/screens/Result.module.css` `.historySpotlight` (703), `.rankEntry` (787–796), `.discoveryRow` (404–413).
- **Problema**: o spec de 200% font cobre Collection, não Result; `rankCopy small` com ellipsis corta info em zoom.
- **Sugestão**: `grid-auto-rows: minmax(4.5rem, auto)` / `min-height: auto`.

#### 12. Collection `stampGrid` mobile: altura fixa 8rem
- **Onde**: `src/screens/Collection.module.css` `@media (max-width: 42rem)` `.stampGrid` (501–508) e `li` `height: 8rem`.
- **Problema**: nomes longos ("São João del-Rei") em colunas de 10rem cortam com `-webkit-line-clamp: 3` sem ellipsis visível.
- **Sugestão**: `grid-auto-rows: 8rem; li { height: auto; min-height: 8rem; }`.

#### 13. Toast `CollectionNotice` sobrepõe CTA no mobile
- **Onde**: `src/design-system/CollectionNotice.module.css` `@media (max-width: 42rem)` (101–111; `bottom: safe-area`).
- **Problema**: `position: fixed; z-index: 400` pode cobrir "Continuar"/"Dica" no Quiz/Result durante o feedback (hint sheet é `z-index: 100`); sem teste e2e para sobreposição.
- **Sugestão**: `bottom: calc(max(0.85rem, env(safe-area-inset-bottom)) + 4.5rem)` em telas < 42rem.

#### 14. Nota: `confetti` fixed com `inset: 0` (Result) e barra de endereço
- **Onde**: `src/screens/Result.module.css` `.confetti` (52–58).
- Não é bug de layout (desligado corretamente em `prefers-reduced-motion`, 1056–1062), mas `100vh`/`fixed` pode deixar um "gap" inferior no mobile com barra dinâmica. Menor.

## Breakpoint matrix notes (320 / 375 / 768 / 1024)

| Rota | 320 | 375 | 768 (tablet) | 1024 |
|---|---|---|---|---|
| Home | h1 em ~4 linhas + `100vw` full-bleed frágil; trilhos com snap OK | OK (spec cobre) | 2×2 OK | 2×2 OK |
| ModeSelection | `.facts` 3 colunas OK; grid vira coluna | OK (spec cobre) | **intro 2 colunas estoura; grid `58dvh` comprime cards** | OK |
| Quiz | pergunta pode quebrar 3 linhas; foto ≥280px mantida | OK (spec cobre) | board 1 coluna, foto `28dvh` curta | OK |
| Result | historySelector 6 colunas marginal | OK (spec cobre) | colapsa em 1 coluna | OK |
| Collection | trilhos OK; stamp 8rem pode cortar nome | OK (spec cobre 200%) | grids 3 colunas OK | 5 colunas OK |
| CompetitionSetup | footer bleed pode ultrapassar; `.segment` sem minmax | OK | `segment4` 4 colunas OK | OK |
| Handoff/Summary | **`100dvh` + `overflow:hidden` corta em 640px** | idem | OK em 834×1112 | OK |
| Credits | `teamList` 2 colunas marginal | OK | 2 colunas OK | OK |

## O que parece sólido

- **Shell**: `App.module.css` `.appShell` com `min-block-size: 100dvh`, `overflow-x: clip`, `overflow-wrap: break-word`, safe-area, e o media query de 42rem que libera o Quiz para scroll de página — o padrão certo.
- **ModeSelection mobile**: grid em coluna com `overflow-y: auto` contido, `max-height: 24rem` em telas baixas, queries `max-height: 45rem` e `max-width: 22rem`.
- **Quiz mobile**: sticky header, foto `clamp(18rem, 42svh, 25rem)` (spec valida ≥280px), opções ≥48px, decisão `overflow: visible`, hint sheet bottom com safe-area, query `min-width: 43rem + max-height: 48rem`.
- **Result mobile**: toggles colapsáveis (spec valida alturas e `aria-expanded`), replay full-width, títulos com ellipsis.
- **Collection mobile**: trilhos com snap, `contain: inline-size`, `overflow-wrap: anywhere`; spec valida rails e 200% font.
- **Touch targets**: todos os controles principais ≥44px (maioria 48–60px).
- **Safe-area**: consistente em shell, Quiz, Result, Handoff, Summary, Setup, Notice, Reveal, Home navbar.
- **Zoom-friendly**: tokens em `rem`, `clamp()` com mínimos adequados.
- **Cobertura e2e**: mobile-experience, phase-9-polish (scrollWidth), accessibility (A/AA), cross-browser, collection (200% font), home.

## Fora de escopo observado

- Maps/backend/contas/ranking global (não auditado).
- Contraste de cores (specs desabilitam `color-contrast`; paleta aprovada).
- `desktop-low` (1280×720) e `ultrawide` (2560×1080) não detalhados.
- `cross-browser.spec.ts` não cobre Competition/Collection em Firefox/WebKit.
- `ResultReveal.module.css`: overlay `fixed` com `min-height: 100dvh/100svh` + `dialog max-height: calc(100dvh - 2.5rem)` — correto, não aprofundado.

Nota: tentei gravar em `/tmp/minasguess-audits/2026-08-05/04-responsive.md` e no diretório de planos, mas ambas as escritas foram bloqueadas pelo modo read-only desta sessão — por isso o relatório completo está impresso aqui.

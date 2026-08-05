# Code review 2 — consolidado (DeepSeek V4 Flash × 4)

**Data:** 2026-08-05  
**Modelo:** `deepseek/deepseek-v4-flash` · effort **max** · `--plan`  
**Agents:** core · UI · design/CSS · tests  
**Relatórios:** `01-core.md` … `04-tests.md`

## Veredito Grok (validação pontual)

| Claim do agent | Veredito |
|----------------|----------|
| P0 competition stuck se `recordLeg` rejeitado | **Parcial** — guard no reducer ok; App não checa retorno. Risco real só com desync/orquestração; vale P2 defesa no App |
| `isVictoryResult` 3/6 inconsistente mascote/SFX | **Falso** pós-fix — Result, mascot e finish-match usam o mesmo helper |
| `open-mode-selection` from result “morto” no produto | **Verdade útil** — reducer aceita result, mas Result não tem botão “Modos”; só Home/collection deep-link |
| `skipRanking` leak em openModeSelection | **Falso** — código já zera `skipRankingRef` |
| Design: baixar hint-sheet de 450→30 | **Não fazer** — 450 foi de propósito (acima do toast 400); sticky header z20 fica *abaixo* |
| zero e2e Comp/Custom | **Confirmado** — gap real de cobertura |
| Result “Seis de seis” em match de 3/9 | **Plausível** — copy hardcoded em Result; personalizado quebra |
| ModeSelection overlap | **Já corrigido** neste branch (height auto + gap); residual = media blocks duplicados |
| Home `100vw` bleed | **Plausível** — risco iOS/scrollbar conhecido |
| `recordLeg` não-idempotente (double call) | **P2 real** se StrictMode/double effect sem guarda |

## Top findings (acionáveis, priorizados)

### P1 — vale fix cedo
1. **Sem e2e/App tests de Competição e Personalizado** — bugs de wiring App↔reducer passam despercebidos (já aconteceu com result/modes).
2. **Copy Result hardcoded em 6** — “Seis de seis” / “antes da sexta resposta” quebram em Personalizado 3/9.
3. **App ignora `recordLeg` no-op** — se reducer rejeitar, phase pode ficar `playing` sem recovery.
4. **CompetitionSetup não oferece Bo5/Bo7** — card ModeSelection / Custom prometem até Bo7; atalho Competição só single/Bo3.

### P2 — qualidade
5. **Idempotência `recordLeg`** — rejeitar leg duplicada do mesmo player/match.
6. **Política de empate em série** — BoN com muitos draws → `champion: draw` no cap; documentar ou sudden-death.
7. **Home `100vw`** — risco de scroll horizontal.
8. **ModeSelection CSS** — fundir 3× `@media (max-width: 45rem)` que se sobrescrevem.
9. **`resultId` constante nos App tests** — mascara bugs de reset.
10. **App.shell modes overflow-x clip + overflow-y visible** — pode virar scroll aninhado (spec CSS).

### P3 / nits (não bloquear)
- formatLabel compartilhado setup/handoff/summary  
- confirm sair mid-match  
- reveal a11y polish extra  
- contrast tokens muted / credits forest  
- facts grid mobile media order  

## Forte (os 4 agents concordam)
- game-core + competition reducer bem testados  
- finish-match / skipRanking no comando  
- orquestração App cuidadosa (preview, StrictMode finalize, handoff fail path)  
- design language ink-shadow + safe-area  
- e2e solo classic/challenge sólidos  

## ROI de testes (ordem sugerida)
1. App: Comp setup → handoff → leg → final (smoke)  
2. App: Custom solo 3 rodadas + skipRanking  
3. Unit: `recordLeg` double-call + orphan path  
4. Unit/UI: Result title/copy usa `cityOrder.length`  
5. resultId muda entre partidas no App.test  

## Não reabrir neste review
- Maps / backend / ranking global  
- Redesign total de CTAs → primitives  
- Baixar z-index da hint-sheet abaixo do toast  

## Status
Review **read-only** — nenhum código de produto alterado por estes 4 agents.  
Correções anteriores (audit pack + ModeSelection gap) **permanecem no working tree**.

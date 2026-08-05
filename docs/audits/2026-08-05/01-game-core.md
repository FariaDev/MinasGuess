# Audit: game-core / competition / session

**Data:** 2026-08-05 · **Branch:** `feature/post-beta-brainstorm` · Auditoria read-only (nenhum arquivo de produto alterado).

## Resumo executivo

O núcleo (`game-core`) está bem desenhado e a maior parte das transições é defensiva, mas a camada nova (Personalizado, Competição) tem lacunas de validação e algumas regras vivem em mais de um lugar. Achados principais: (1) `replay` reusa `state.result.rules` sem revalidar contra o modo, divergindo da semântica de `start`; (2) `recordLeg` aceita leg de p2 sem o leg p1 do mesmo match, podendo produzir `final`/placar incoerentes; (3) `isValidMatchRules` aceita `totalDurationMs` inconsistente com `roundDurationMs × cityCount`, permitindo timeout total antes do fim das rodadas; (4) `resultIdRef` não é limpo em `startMode`, podendo fazer `finishMatch` idempotente engolir uma segunda partida (ranking/carimbo não gravam); (5) `open-mode-selection` é no-op a partir de `result`, quebrando a navegação "Modos" pós-partida. Há também problemas de copy/edge no Resultado, no Handoff Bo5/Bo7 e no ranking com `total` variável.

## Achados

### P1

- **`replay` carrega regras do resultado anterior sem revalidar contra o modo**
  - **Onde:** `src/game-core/reducer.ts:47-53` (`case 'replay'`) e `src/game-core/api.ts:35-49`
  - **Problema:** `replay` usa `event.rules && isValidMatchRules(...) ? event.rules : state.result.rules`. Se o resultado for um `result-timeout` de Desafio (ex.: leg de Competição em Desafio), o replay reproduz as regras de Desafio (0 dicas, 1 foto) em vez do preset do modo — inconsistente com `start`, que resolve `rulesForMode(mode)` quando não há override. `api.replay()` sempre envia `rules` (api.ts:40-48), então `rulesForMode` nunca é consultado no caminho de replay. Um resultado de Personalizado (`cityCount: 3`) também faz o replay reusar regras custom.
  - **Repro:** partida Personalizada solo 3 rodadas → resultado → "Jogar novamente" → `core.replay()` monta `cityOrder` de 3 cidades com `rules` custom (correto para replay do que foi jogado, mas divergente da semântica de `start`); Desafio `result-timeout` → replay reusa regras de Desafio.
  - **Sugestão:** no `replay` sem override, resolver `rulesForMode(state.result.mode)` em vez de reusar `state.result.rules`; ou documentar explicitamente "replay reproduz as regras do resultado" e ajustar `api.replay` para só enviar `rules` quando o modo não for preset.

- **`recordLeg` aceita leg de p2 sem o leg de p1 do mesmo match**
  - **Onde:** `src/competition/reducer.ts:28-49` (ramo `if (!p1Leg) return { ...state, legs, phase: 'leg-summary' }`)
  - **Problema:** se p2 registrar resultado sem o leg p1 do match (orquestração corrompida, ou `startCompetitionTurn` falhar silenciosamente — App.tsx:457-460 — e o App ainda chamar `recordLeg`), o `recordLeg` de p2 cai em `leg-summary` sem computar vitória; `currentPlayer` continua `p2` e o placar nunca registra o match — UI pode ficar presa ou `champion` incorreto.
  - **Repro:** `beginPlaying` → `recordLeg(result p2)` direto → `phase === 'leg-summary'` com `legs` só do p2.
  - **Sugestão:** no reducer, rejeitar `recordLeg` quando `currentPlayer === 'p2'` e não existir leg `p1` do mesmo `matchIndex`; ou validar no App antes de `recordLeg`.

### P2

- **`isValidMatchRules` não valida consistência entre `totalDurationMs` e `roundDurationMs × cityCount`**
  - **Onde:** `src/game-core/rules.ts:69-82`
  - **Problema:** `buildMatchRules` sempre produz `totalDurationMs = cityCount × roundMs` (rules.ts:62), mas `isValidMatchRules` aceita qualquer `totalDurationMs > 0`. Um estado com `totalDurationMs < roundDurationMs` encerra por "timeout total" antes de qualquer resposta, com `history` parcial e `status: 'timeout'`; na Competição, `elapsedMs` desempata e penaliza quem perdeu o total cedo.
  - **Repro:** `start` com `rules = { roundDurationMs: 20_000, totalDurationMs: 1_000, cityCount: 3, ... }` → `activeRound` com `totalRemainingMs: 1_000`; tick de 1s → `result-timeout` com `history: []`.
  - **Sugestão:** exigir `totalDurationMs === null || totalDurationMs === roundDurationMs * cityCount` em `isValidMatchRules` (ou recalcular em `activeRound`).

- **`finishMatch` pode reusar `resultId` ao iniciar nova partida sem passar por `home`/`replay`**
  - **Onde:** `src/app/App.tsx:277-280` + `finalizedResultIdRef` (App.tsx:280, 340); limpeza só em `goHome`/`replay`/`startCompetitionTurn`/`replayCompetition`/`playFromCollection`
  - **Problema:** `startMode` (App.tsx:204-214) não limpa `resultIdRef`. Fluxo "Resultado → Modos (navbar) → Clássico" ou "Resultado → Home → Jogar agora → Clássico" reutiliza o `resultId` antigo; `finishMatch` é idempotente por `processedResultIds`, então a segunda partida **não grava ranking, carimbo nem conquistas** (e o `currentAttemptId` do Resultado fica errado). Confirmado: `handleModeSelect`/`confirmCompetitionSetup`/`confirmCustomSetup` também não limpam os refs.
  - **Repro:** jogar até o resultado → Home → "Jogar agora" → jogar até o fim → `finishMatch` com o mesmo `resultId` → `processedResultIds` já contém o ID → nada é gravado.
  - **Sugestão:** mover a limpeza de `resultIdRef`/`finalizedResultIdRef`/`currentAttemptId`/`finishOutput` para dentro de `startMode` e dos handlers de competição (ou gerar `resultId` novo a cada transição para resultado).

- **`open-mode-selection` é no-op a partir de `result` (nav "Modos" pós-partida)**
  - **Onde:** `src/game-core/reducer.ts:20-21`; `App.tsx:395-402` (despacha de qualquer tela)
  - **Problema:** o GUIA (2026-08-04) estendeu `start` para aceitar `result`, mas `open-mode-selection` continua restrito a `menu`. Clicar em "Modos" no Resultado (ou no handoff da Competição) não muda nada — o evento é descartado e a URL continua `?screen=result`.
  - **Repro:** jogar até o resultado → clicar "Modos" na navbar → nada acontece.
  - **Sugestão:** aceitar `open-mode-selection` também a partir de `result` (com limpeza de refs), ou fazer o handler chamar `goHome` antes de despachar.

### P3

- **Duplicação da regra de vitória em três pontos (risco futuro)**
  - **Onde:** `src/app/commands/finish-match.ts:61-64` (`resultCue`), `src/screens/Result.tsx:86` (`isVictory`), `result-mascot.ts` (`selectResultMascot`)
  - **Problema:** o limite `hits >= ceil(total/2)` vive em 3 lugares; se um mudar, áudio/mascote/confetti divergem. É duplicação já documentada no GUIA, mas agora com um quarto consumidor (mascote).
  - **Sugestão:** extrair `isVictoryResult(result)` para um módulo compartilhado e usar nos três.

- **`CompetitionHandoff` não conhece Bo5/Bo7**
  - **Onde:** `src/screens/CompetitionHandoff.tsx:20-25`
  - **Problema:** `matchLabel` trata `best-of-3` e qualquer outro formato como "Partida única". No Personalizado 1v1 Bo5/Bo7, o handoff mostra "Partida única" na partida 3 de 5 — informação errada.
  - **Repro:** Personalizado → 1 vs 1 → Melhor de 5 → handoff P1 diz "Partida única".
  - **Sugestão:** usar `seriesLength`/`formatLabel` de `src/competition/rules.ts` para "Partida X de N".

- **Ranking local não guarda `cityCount`; Personalizado solo de 3 rodadas mistura `total=3` com partidas de 6**
  - **Onde:** `src/persistence/ranking.ts:9-22, 70-73`; `attemptFor` em `finish-match.ts:66-81`
  - **Problema:** `RankingAttempt` não tem `rules`/`cityCount`; `record` grava sob a chave do modo (`minasguess_ranking_classic_6r`) com `total` variável. Um Personalizado de 3 rodadas compara com partidas de 6 — posição e exibição distorcidas, e `displayEntries` não indica a configuração.
  - **Sugestão:** incluir `cityCount`/`rules` no `RankingAttempt` (ou chave própria para Personalizado) e filtrar/exibir o total no Resultado.

- **`Result` em `previewMode` revela cidade específica no selo do passaporte**
  - **Onde:** `src/screens/Result.tsx:91-98` (`passportSealLabel(currentCity.id, ...)` quando `travelStamp` é null)
  - **Problema:** em `?screen=result` (preview), o selo usa a inicial da primeira cidade do `cityOrder` — um spoiler leve de carimbo numa rota de revisão que não grava nada.
  - **Sugestão:** em `previewMode` sem `travelStamp`, usar selo genérico `MG`.

- **`navigate-image` com `atMs` não-monotônico pode furar o guard**
  - **Onde:** `src/game-core/reducer.ts:143-149`
  - **Problema:** `atMs - lastImageNavAtMs < IMAGE_NAV_GUARD_MS` com relógio injetado regressivo (testes) produz diferença negativa e passa; sem impacto em produção (clock real monotônico), mas o núcleo determinístico deveria usar `Math.abs` ou exigir monotonicidade.
  - **Sugestão:** `Math.abs(atMs - state.lastImageNavAtMs) < IMAGE_NAV_GUARD_MS`.

## Inconsistências

| Regra | Onde é definida | Onde é usada | Divergência |
|---|---|---|---|
| Vitória = `hits >= ceil(total/2)` | `finish-match.ts:63` | `Result.tsx:86`, `result-mascot.ts` | Duplicada em 3 pontos (risco de divergência; já documentado no GUIA) |
| `totalDurationMs = cityCount × roundMs` | `buildMatchRules` (rules.ts:62) | `isValidMatchRules` (rules.ts:69-82) | Validação aceita totais arbitrários → estado inconsistente possível |
| Replay reusa `state.result.rules` | reducer.ts:49 | api.ts:40-48 (sempre envia `rules`) | `start` resolve presets; `replay` reusa regras do resultado — semântica divergente |
| Ranking por chave de modo com `total` variável | ranking.ts:5-8, 73 | `attemptFor` (finish-match.ts:73) | Personalizado de 3 rodadas grava "classic" com `total=3` na lista de 6 |
| `open-mode-selection` só de `menu` | reducer.ts:20-21 | App.tsx:395-402 (despacha de qualquer tela) | Nav "Modos" a partir de `result` é no-op |
| Handoff format label | CompetitionHandoff.tsx:20-22 | `seriesLength`/`formatLabel` (competition/rules.ts) | Handoff não conhece Bo5/Bo7 |

## O que parece sólido

- **Timer do Desafio com uma única fonte de tick** (App.tsx:343-354) + teste de dreno contínuo em feedback (game-core.test.ts:99-119) — correção da auditoria beta bem coberta.
- **Guardas de transição do core** (`canStartMatch`, `validCityOrder`, `CONTINUE_GUARD_MS`, `IMAGE_NAV_GUARD_MS`) e rejeição de `answer` fora do range (reducer.ts:117).
- **`buildMatchRules`/`rulesForMode`** — presets bit-compatíveis, clamps corretos.
- **`canApplyFetimonFreeHint`** como gate único (rules.ts:84-97), usado no reducer e no App (App.tsx:562-568).
- **`finishMatch` idempotente** via `processedResultIds`/`resultId` estável, com `skipRanking` preservando coleção/carimbo (finish-match.test.ts:85-113).
- **`resolveFetimonSpawn`/`shouldGrantFetimonFreeHint`** — determinísticos por seed, overrides de teste limpos.
- **Série Bo3/Bo5/Bo7** (`winsNeeded`, `isTournamentOver`, `resolveChampion`) e empate (competition.test.ts:119-130) — lógica de torneio correta e testada.
- **Persistência defensiva** (`normaliseProgress`, `capProcessedIds`, merge) em ranking, travel-stamp, achievements, secrets e fetimon-collection.
- **`createReviewResult`** responde 6/6 sem gravar nada (preview) e o teste de `?screen=result` não persiste.

## Fora de escopo observado

- **Conteúdo/schema:** `options` com 4 alternativas e `correctOptionIndex` 1–4 (schema.ts:36-37); `answer` valida `1..options.length`, consistente com o conteúdo.
- **E2E:** `tests/e2e/` não cobre Competição nem Personalizado (GUIA registra "sem e2e dedicado ainda") — recomendado um e2e mínimo setup → handoff → leg → final antes de publicar.
- **Multi-abas/storage concorrente** e **build de produção** continuam fora da cobertura (risco documentado no GUIA).
- **`setFetimonSpawnChanceOverride`** persiste em estado module-level entre testes (fetimon-spawn.ts:16-27) — risco de vazamento entre testes do mesmo worker, não de produto.

---

A auditoria é read-only e não alterou nenhum arquivo do repositório. Como estou em plan mode, não consegui gravar o relatório em `/tmp/minasguess-audits/2026-08-05/01-game-core.md` — o relatório completo está impresso acima (salve-o onde precisar). Se quiser, posso repetir o audit com o mesmo formato após sair do plan mode e gravar o arquivo diretamente.

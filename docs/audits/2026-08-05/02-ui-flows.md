# Audit: UI flows / screens

Data: 2026-08-05 · Escopo: fluxos, orquestração de telas, CTAs/copy, dead ends, paridade Competição × Personalizado, Home. Li `AGENTS.md` e `GUIA_DE_OWNERSHIP.md` antes da análise. Nenhum código foi alterado.

## Resumo executivo

O funil principal (Home → modo → Quiz → reveal → board → replay) está sólido, com guardas de fase no core (`src/game-core/reducer.ts`), idempotência de finalização (`finish-match.ts`, `finalizedResultIdRef`) e testes de App cobrindo navegação. As fragilidades reais estão na **orquestração de UI do Personalizado vs Competição** e em **dead ends pontuais**:

- **P1 (UX)**: no Personalizado 1v1, o `rulesMode` **não segue a troca de "Estilo base"** — o resumo/CTAs mostram um modo, o jogo roda outro. Raiz: `CustomSetup.tsx` `applyPreset()` só muda os knobs; `start()` envia `competition.rulesMode` com o valor **antigo**. Repro: Personalizado → "1 vs 1" → "Desafio" → "Começar disputa" → handoff diz "Modo Clássico" e o Quiz usa 30s/2 fotos.
- **P1 (a11y)**: o reveal (`ResultReveal.tsx`) usa `aria-modal="true"` sem foco inicial dentro do overlay e sem rótulo — o foco pode cair no "Ampliar imagem" do Quiz desmontado.
- **P1 (fluxo)**: sair para a Home durante o **feedback de rodada** abandona o resultado sem aviso; em `startCompetitionTurn`, se `start` falhar, o App fica em `menu` com a UI de competição ativa.
- **P2 (paridade)**: `CompetitionSummary` usa "6 rodadas" fixo e "N/6" mesmo em Personalizado de 3 rodadas; o handoff Bo3 não mostra o placar acumulado; a Home não tem atalho "Modos" no navbar.

## Achados

### P0

Nenhum bloqueio total de fluxo encontrado.

### P1

#### 1. Personalizado 1v1 ignora a troca de "Estilo base"
- Onde: `src/screens/CustomSetup.tsx` (`applyPreset`, `start`), `App.tsx` (`confirmCustomSetup`).
- Problema: `applyPreset` atualiza `knobs` mas **não** `rulesMode`; `start()` envia `competition: { rulesMode, rules, … }` com o valor antigo. A disputa roda com regras Clássicas mesmo o resumo mostrando "Desafio".
- Repro: Personalizado → "1 vs 1" → "Desafio" → "Começar disputa" → handoff "Modo Clássico", Quiz com 30s/2 fotos.
- Sugestão: em `applyPreset`, chamar também `setRulesMode(mode)`; adicionar teste de `onConfirm` verificando `competition.rulesMode === 'challenge'`.

#### 2. Reveal do resultado: dialog sem foco inicial nem rótulo
- Onde: `src/screens/ResultReveal.tsx` (overlay `aria-modal="true"`, `aria-labelledby` no div, foco em `advanceRef` no effect) e `Result.tsx` (board desmontado durante o reveal).
- Problema: o foco inicial não é movido para dentro do overlay no mount; `aria-modal="true"` sem foco aprisionado efetivo e sem `aria-label` no contêiner faz o leitor anunciar "dialog" sem nome.
- Repro: pós-partida, o foco pode cair no botão "Ampliar imagem" do Quiz (desmontado).
- Sugestão: usar `<dialog open>` com `showModal()` e `aria-labelledby` no `h2`, ou mover o foco para o card no mount.

#### 3. Abandono durante o feedback pode "pular" o resultado
- Onde: `src/app/App.tsx` `goHome`; `src/game-core/reducer.ts` (`home` aceito em qualquer fase); `src/screens/Quiz.tsx` (brand → `onHome`).
- Problema: sair para a Home durante `answered-feedback` (rodada final inclusive) abandona o resultado sem aviso; ranking/carimbo da tentativa não são gravados. Em `startCompetitionTurn`, se `start` falhar, o estado fica em `menu` com a UI de competição ativa (dead-end silencioso).
- Sugestão: `goHome` com `window.scrollTo(0,0)`; em `startCompetitionTurn`, se `next.phase !== 'active-round'`, exibir erro em vez de voltar silenciosamente.

### P2

#### 4. CompetitionSummary usa "6 rodadas" fixo e "N/6" mesmo em Personalizado
- Onde: `src/screens/CompetitionSummary.tsx` (`FinalSummary.metaLine`, `MatchSide` `result.hits}/6`).
- Problema: Personalizado 1v1 de 3 rodadas mostra "…· 6 rodadas" e "2/6" — valor errado.
- Sugestão: usar `state.setup.rules.cityCount` no `metaLine` e no `MatchSide`.

#### 5. Home: seção "Modos" sem link no navbar
- Onde: `src/screens/Home.tsx` (navbar com "Como jogar" e "Modos" como âncoras).
- Problema: o navbar ancora para `#atlas-modos`, mas não há atalho para abrir a tela de modos (`?screen=modes`); só o CTA "Jogar agora".
- Sugestão: adicionar botão "Modos" no navbar; manter a ordem atual ("Como funciona" antes de "Modos").

#### 6. Handoff Bo3 não mostra o placar acumulado
- Onde: `src/screens/CompetitionHandoff.tsx` (mostra "Partida X de 3" mas só exibe o placar quando `format==='best-of-3'`).
- Problema: em séries, o jogador não sabe o placar parcial ("match point").
- Sugestão: mostrar sempre "Placar: {wins.p1} × {wins.p2}" em séries.

#### 7. Result: "Registrando progresso local…" mesmo com carimbo salvo
- Onde: `src/screens/Result.tsx` `stampSummary` (quando `travelStamp` é `null`).
- Problema: se `finishMatch` não gravar (ex.: falha de storage), a mensagem fica permanente.
- Sugestão: quando `travelStamp === null` e não é preview, mostrar "Não foi possível registrar o carimbo neste navegador.".

### P3

#### 8. MatchSummary: "Próxima partida" em séries encerradas por `matchesCompleted`
- Onde: `src/screens/CompetitionSummary.tsx` `MatchSummary` (botão "Próxima partida" com `onContinue` → `advanceFromMatchSummary`).
- Em Bo5 com 3 partidas (1-2), o `match-summary` mostra "Próxima partida" mesmo sendo a última. Sugestão: esconder/renomear quando `isTournamentOver`.

#### 9. Copy: "sem relógio total" vs "Desligado"
- Onde: `src/screens/CustomSetup.tsx` (`clockLabel`) e `CompetitionSetup.tsx` (sem o knob).
- Sugestão: unificar o rótulo do estado desligado e indicar no setup da Competição que o relógio total segue o preset.

## Inconsistências (entre modos/telas)

1. **Personalizado vs Competição (setup)**: `CompetitionSetup` não expõe rodadas/tempo/fotos/relógio; `CustomSetup` 1v1 expõe tudo — mas `rulesMode` não segue a troca de estilo (P1-1). Resumo do `CompetitionSetup` ("Melhor de 3 · Desafio · Queijim × Lobino") vs resumo do `CustomSetup` (com knobs) — ok, mas o summary do jogo usa "6 rodadas" fixo.
2. **Handoff vs Summary**: handoff diz "Partida única" / "Partida X de 3"; `LegSummary` diz "Partida" / "Partida X". Labels divergem entre telas. Handoff não mostra placar em Bo3; `MatchSummary` mostra "a X a Y".
3. **Resultado single-player vs competição**: single grava ranking/carimbo/FETIN; competição grava coleção/FETIN mas **não ranking** (`skipRanking`) — a UI não avisa o jogador de que o placar não entra no ranking local.
4. **A11y de CTAs**: `Collection` `FetimonCard` tem `tabIndex={0}` sem função (não é botão) — foco perdido para teclado sem ação (P3 leve).
5. **Copy contraditória (pt-BR)**: `quiz-feedback-copy` para timeout diz "A resposta era {city}." — no timeout **não houve resposta** (P3).

## O que parece sólido

- **Funil Clássico/Desafio**: Menu → Modos → start imediato → Quiz → feedback com guarda de 200ms → continue/finish → reveal → board → replay/Home. Guardas de fase no core (`canStartMatch`, `continue`/`finish` só em feedback) e idempotência de finalização protegem replay e segunda perna.
- **Competição**: estado puro (`src/competition/reducer.ts`) consistente — `recordLeg` P1 → leg-summary → handoff P2 → match-summary/final; empate não dá vitória; `isTournamentOver` cobre `winsNeeded` e `matchesCompleted`. O fix de 2026-08-05 (start a partir de `result`) está correto e coberto.
- **Result**: reveal com steps derivados (sem unlocks vazios), failsafe de 450ms, board com confetti/mascote, share com fallback em 3 níveis, painéis mobile recolhidos por CSS sem remover DOM; `prefers-reduced-motion` colapsa o reveal.
- **Home**: ordem "Como funciona" (timeline) antes de "Modos" (grade 2×2) — atende o pedido; CTAs "Jogar agora" coerentes.
- **Avisos de coleção**: `CollectionNotice` com timers, × e failsafe; limpeza em `goHome`/`replay`/`openModeSelection`/`openInformational`.
- **Fetimons**: spawn determinístico por `cidade:rodada:imageId`, reaparece após coletar, dica grátis com `canApplyFetimonFreeHint` e `hintGiftToken` — fluxo bem costurado entre Quiz/ClueScene/ImageViewer/App.
- **A11y básica**: `dialog` nativo no CityNotebook/ImageViewer com foco restaurado; `aria-live` nos status; `aria-label` nos painéis do Result.

## Fora de escopo observado

- Maps, backend, contas e ranking global: não avaliados (fora do escopo).
- `ImageViewer`/`CityNotebook` (zoom, caderno): fora do foco principal, sem sinais de dead-end; caderno fica aberto sob o visualizador (Escape fecha o visualizador primeiro) — documentado no guia.
- Acessibilidade de contraste/zoom (Axe/e2e em `accessibility.spec.ts` e `mobile-experience.spec.ts`): não reavaliado.
- Copy editorial das 30 cidades (curiosidades, falas raras): não auditada (pipeline editorial).
- Safari/iPhone real: citado como risco no guia; não testado aqui.

---

Nota: não consegui gravar o arquivo porque esta sessão está em **modo de leitura** (plan mode) e o caminho `/tmp/minasguess-audits/...` está fora do workspace — o sistema bloqueou a escrita. O relatório completo está impresso acima. Se quiser, posso salvá-lo em `~/.commandcode/plans/` ou você pode rodar fora do plan mode para gravá-lo em `/tmp`.

# Auditoria consolidada — 2026-08-05

**Método:** 4× Command Code headless (`deepseek/deepseek-v4-flash`, `--effort max`, `--plan`)  
**Relatórios brutos:** `01-game-core.md` · `02-ui-flows.md` · `03-design.md` · `04-responsive.md`  
**Validação Grok:** checagem pontual no código dos P1 mais quentes (não é re-audit completo).

---

## Top prioridade (validado / alto sinal)

| ID | Sev | Área | Achado | Status validação |
|----|-----|------|--------|------------------|
| G1 | **P1** | core/nav | `open-mode-selection` só aceita `phase === 'menu'` — "Modos" no Result/handoff é no-op | **Confirmado** (`reducer.ts:20-21`) |
| G2 | **P1** | session | `startMode` **não** limpa `resultIdRef`/`finalizedResultIdRef` — se o usuário for Result → Modos (sem `goHome`) → nova partida, `finishMatch` pode pular ranking/carimbo | **Confirmado** (`App.tsx` startMode 205–214 vs limpeza só em goHome/replay/comp) |
| G3 | **P1** | competition UI | Handoff só formata Bo3; Bo5/Bo7 caem em "Partida única" e sem placar | **Confirmado** (`CompetitionHandoff.tsx:20-25`) |
| G4 | **P1** | competition UI | `MatchSide` ainda mostra `hits/6` hardcode | **Confirmado** (`CompetitionSummary.tsx:317`; metaLine já usa `cityCount`) |
| D1 | **P1** | design | Texto `folha` sobre papel ≈ 3,1:1 (AA falha em massa no secundário) | Plausível (tokens); axe com contrast off |
| D2 | **P1** | design | Travel stamp: `folha` sobre `noite` ≈ 1,8:1 — carimbo ilegível | Plausível (CSS citado) |
| D3 | **P1** | design | z-index: CollectionNotice (400) vs hint-sheet (100); Fetimon z3 sob curiosity z5 | Plausível |
| R1 | **P1** | responsive | Handoff + Summary: `100dvh` + `overflow: hidden` + nested scroll — corta em viewports baixas | Plausível (CSS); shell de setup já foi corrigido antes |

## Achados rebaixados / falsos positivos

| ID | Claim do agent | Veredito |
|----|----------------|----------|
| U1 | Personalizado 1v1: `applyPreset` não seta `rulesMode` | **Falso positivo** — `CustomSetup.tsx:83-86` chama `setRulesMode(mode)` + knobs |
| G-replay | Replay reusa `result.rules` em vez de preset | Em geral **intencional** (rejogar a mesma config, esp. Personalizado). Documentar, não “bug” |
| G-recordLeg | p2 sem p1 | Só se orquestração quebrar; defensivo P2, não repro de produto |
| G-totalDuration | `isValidMatchRules` aceita total arbitrário | Real na validação, mas UI só passa por `buildMatchRules` — P2 API/defesa |

## Outros P2 úteis (sem revalidar linha a linha)

- Summary “Próxima partida” quando torneio já acabou por `matchesCompleted`
- Labels Bo5/Bo7 / placar no handoff (além do hardcode de format)
- Ranking local sem `cityCount` → Personalizado 3r mistura com 6r na mesma chave de modo (mas Personalizado usa `skipRanking: true` no solo custom — **mitigado** no caminho principal; still risk se ranking for reativado)
- Fontes 11px no crédito/expand do Quiz mobile
- Home `100vw` + margin trick frágil
- CTAs/competition reimplementam botões fora dos primitives (dívida de design)
- Reveal a11y: foco inicial / dialog naming
- Sair no feedback abandona sem gravar (by design? UX gap)

## O que os 4 agents acharam sólido

- Funil clássico/desafio + guards de fase
- Competition reducer (wins, empate, BoN) + fix start-from-result
- `buildMatchRules` / presets
- Fetimon spawn determinístico + free hint gate
- Shell overflow-x clip; e2e mobile cobre bastante do Quiz/Home
- Tokens oklch centralizados

## Gaps de cobertura

- Sem e2e dedicado Competição / Personalizado
- Sem browser real nesta rodada (responsive/design = CSS estático)
- Contraste desligado no axe CI

## Próximo passo sugerido (quando quiser implementar)

1. **Fix pack P1 navegação/session:** `open-mode-selection` from `result` + limpar resultIds em `startMode`/`openModeSelection`
2. **Fix pack competition labels:** Handoff Bo5/7 + placar; Summary `/cityCount` no MatchSide
3. **Responsive competition shells:** page scroll como Quiz/setup
4. **Design contraste:** stamp text + política de `folha` no body
5. z-index toast vs hint-sheet / Fetimon vs bolha

Nenhum código de produto foi alterado **pela auditoria** (só leitura).

## Status pós-fix (mesmo dia)

Pack implementado nos itens reais (P1 + P2 acionáveis). Fora de escopo
mantido: falso positivo `applyPreset`/`rulesMode`, redesign total de CTAs
para primitives, confirm “sair no feedback?”, schema de ranking com
`cityCount` (Personalizado já usa `skipRanking`).

Validação: vitest 177 · lint.

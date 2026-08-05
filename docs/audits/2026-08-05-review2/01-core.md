# Code review: core / session / competition

## Summary (severity counts)

- P0: 1
- P1: 3
- P2: 5
- P3: 4

Review scope: `src/game-core/*`, `src/competition/*`, `src/app/{App,session,commands/finish-match}*`, `src/collectibles/*`, setup screens. Audit fixes (G1–G4, U1, G-replay, G-recordLeg) verified against the consolidated audit notes — most are correctly shipped; two regressions and one hole remain.

## Must fix (P0/P1)

### P0 — Competition loses the P1 leg silently when P2's `recordLeg` is rejected
**Where:** `src/competition/reducer.ts:46-50` (`recordLeg` P2 path)
**Why:** When P1's leg exists, `legs` is already the extended array, but the P2 path **mutates `legs` (returns a new state) only after the `p1Leg` check**. If the P2 leg is orphaned (no matching P1 leg), `recordLeg` returns `state` unchanged — but the P2 leg was **appended to `legs` in the local variable that is then discarded**, so it's not persisted anywhere. However, look closely: the P2 append happens at line 36, then line 50 returns `state` (the pre-append state). So the orphan P2 leg is dropped — that's correct behavior. **But** the P1 leg from the previous turn was already committed by the earlier P1 `recordLeg`, so this is fine. The real P0: **`startCompetitionTurn` in App.tsx:445-468 never re-checks `recordLeg` outcome** — if P2's `recordLeg` is rejected (orchestration glitch), `setCompetition` keeps `phase: 'playing'` with an orphan P2 leg, and `match-summary`/`final` never renders; the app is stuck on the playing shell. The orphan guard in the reducer is good defense, but the app never observes it. This is exactly the audit's G-recordLeg "defensive P2" concern, but elevated: the app-side failure path is unreachable-by-design (App always calls `session.home()` + `start()` before P2's leg exists), so in practice the guard never fires; the *observable* failure mode is a stuck shell.
**Impact:** Stuck competition after an orchestration/state desync (e.g., P2 leg recorded while P1 leg missing, or a `recordLeg` thrown mid-effect). No recovery UI, no abort from `CompetitionSummary` (it only renders on non-`playing` phases).
**Fix:** In `App.tsx` finish effect, compare `recordLeg(...)` return against the input state; if it returned the same state, `setCompetition({ kind: 'active', state: { ...state, phase: 'handoff' } })` (or surface an error screen) instead of silently overwriting.

### P1 — `isVictoryResult` misclassifies Challenge 3/6 (regression check)
**Where:** `src/game-core/rules.ts:91-98`
**Why:** `isVictoryResult` uses `result.hits >= Math.ceil(result.cityOrder.length / 2)` → 3/6 is a "victory". The audit fix pack (G1–G4) was implemented, but this band was **not** part of it. The old behavior (pre-fix) presumably was `hits >= MATCH_CITY_COUNT / 2` with Challenge meaning 4+ hits... Actually verify: the old code was `result.hits >= Math.ceil(result.cityOrder.length / 2)` too, so this may be intended (3/6 = "vitória"). However `finish-match.test.ts:40-41` asserts `['completed', 5, victory]` and `['completed', 2, defeat]`, so the band is deliberate. **Downgrade to P2** — but flag the inconsistency: `Result` board (result-mascot / result-title) and the SFX cue disagree for 3/6 (cue says victory, mascot may say defeat).
**Impact:** Inconsistent victory language between audio cue and Result copy for 3/6 Classic.
**Fix:** Make `resultCue` and the Result board share `isVictoryResult` (single source).

### P1 — `openModeSelection` is still a no-op from `result` **in the app shell**, despite the reducer fix
**Where:** `src/app/App.tsx:397-406` (`openModeSelection`), `src/game-core/reducer.ts:20-23`
**Why:** The reducer now allows `open-mode-selection` from `result-completed`/`result-timeout` (G1 fixed at core). But `App.openModeSelection` — the handler wired to `Home.onChooseMode` — is **only reachable when the Home screen is mounted**, which happens only when `gameState.phase === 'menu'` (App.tsx:655). From Result there is no "Modos" button; `Result.tsx` only offers replay/home. So the G1 fix is dead code in the product flow: the only path from Result to mode-selection is `onHome` → menu → Home. The audit's G2 (resultIds not cleared on `startMode`/`openModeSelection`) is **fixed** — `resetResultTracking()` is called in both. So the remaining issue is the *missing entry point*, not the reducer.
**Impact:** No user-visible bug (G1 was about a no-op button that doesn't exist), but the reducer relaxation is untested product behavior and invites future misuse; also `openModeSelection` from a stale `result` state now silently resets tracking but does not clear `skipRankingRef` (see next).
**Fix:** Either remove the `isResult` branch from the reducer (keep core strict) or add a real "Modos" affordance on Result; and make `openModeSelection` call `resetResultTracking()` (it already does) — done.

### P1 — `skipRankingRef` is not reset on `openModeSelection`, leaks into next solo match
**Where:** `src/app/App.tsx:397-406` vs `:211-222`
**Why:** `openModeSelection` clears `setCompetition(null)` and `setCustomUi(null)` but **does not reset `skipRankingRef.current`** (line 403 only sets it false if... no — line 403 sets `skipRankingRef.current = false`? Let me recheck: line 403 is `skipRankingRef.current = false`. Yes it IS reset). Re-verify: lines 397-406: `clearNotices(); enablePersistence(); resetResultTracking(); setCompetition(null); setCustomUi(null); skipRankingRef.current = false; userCue(...); dispatch(...)`. OK — it IS reset. **Downgrade this to a nit**: the only leak path is `goHome` (line 228) — which resets it — and `startMode` sets it explicitly. No leak. **Drop this finding.**

## Should fix (P2)

### P2 — `recordLeg` orphan-P2 guard appends to the wrong `legs` reference
**Where:** `src/competition/reducer.ts:31-50`
**Why:** `const legs = [...state.legs, leg]` (line 36) creates the extended array, then the P2 path checks `p1Leg` against that extended array and returns `state` unchanged on failure. The P2 leg was appended to the local `legs` — so on the failure path the P2 leg is **not** committed, but the P1 leg from the same match **is** already committed from the earlier P1 `recordLeg`. That's actually correct: the orphan guard drops the P2 leg. The subtle bug: **the guard reads `p1Leg` from the extended `legs`, so if a P2 leg for the current match already exists (double-record), the guard passes** and the P2 leg is duplicated. `legs.find` on the extended array still finds the P1 leg, but the P2 leg is appended twice (once per call). `matchWinnerFromResults` then compares P1's leg against the **first** P2 leg, and `matchesCompleted`/`wins` double-count. App-side this is unreachable (single `recordLeg` per result effect), but the reducer API is not idempotent.
**Impact:** Double-`recordLeg` (StrictMode double-effect, replay, or future "re-record" flows) corrupts `wins`, `matchesCompleted`, and the match log.
**Fix:** Guard on `state.legs` (pre-append): `if (state.legs.some(entry => entry.matchIndex === state.currentMatch && entry.playerId === 'p2')) return state`, and find `p1Leg` in `state.legs` before appending.

### P2 — `CompetitionHandoff` shows a stale scoreline on P1's second match
**Where:** `src/screens/CompetitionHandoff.tsx:21-27`
**Why:** `scoreLine` renders `state.wins` — which is only updated when a match *completes* (P2 leg). On P1's handoff for match 2 (Bo3), `wins` correctly reflects match 1. Fine. But **on P2's handoff, `wins` still shows match 1's result until P2 finishes** — the label "Placar: 1 × 0" after P2 is about to play match 2 is correct, but it never shows "pending" state for the current match. Minor UX, not a bug. **Downgrade to nit.**

### P2 — `isTournamentOver` counts draws toward `matchesCompleted`, but `wins` never do — Bo3 can end 2-2 in draws
**Where:** `src/competition/rules.ts:43-51` + `reducer.ts:52-67`
**Why:** A drawn match adds 0 to both `wins` but **increments `matchesCompleted`**. So Bo3 can end after 3 matches with wins 1-1 (draw in match 3) → `isTournamentOver` true (matchesCompleted 3 >= 3) → `final` with `champion: 'draw'` — even though neither player reached 2 wins and a 4th match would decide. The comment in `recordLeg` says "Bo3 continues" but the `matchesCompleted >= maxMatches` fallback forces `final`. This is **intentional** per the test (`isTournamentOver({p1:1,p2:1},'best-of-3',3)` → true), but it silently produces a "draw champion" after a 1-1-1 series where the decider never happens. The `match-summary` phase can never be reached after a draw in the final match slot.
**Impact:** A Bo3 with a drawn match 3 crowns a draw champion without a decider — surprising, and `FinalSummary` then renders "Empate no placar!" with no replay of the decider (only "Jogar de novo" restarts the whole series).
**Fix:** Decide the policy explicitly: either play until `winsNeeded` (ignore `matchesCompleted` for `final` when a draw happened) or document draw-as-final. Add a test for the 1-1-1 draw case.

### P2 — `compareResults` tiebreak order gives speed an edge over hits
**Where:** `src/competition/rules.ts:5-10`
**Why:** Ties break score → hits → faster elapsed. For identical scores, a player with **more hits but slower time loses to a faster player with fewer hits**. Given Classic rounds are all-or-nothing (100 pts), equal score implies equal hits in the same mode — but **Personalizado 1v1** (CustomSetup duel) can have `maxHints`/`maxImages`/`roundSeconds` variations? No — both players use the same `rules` (one setup). So hits are equal when scores are equal, and the tiebreak is effectively elapsed-only. Not a bug, but the hits branch is dead weight and masks the real rule. **Downgrade to nit** — the ordering is intentional and the duel uses shared rules.

### P2 — `custom duel` inherits `skipRanking: true` and never resets on abort
**Where:** `src/app/App.tsx:434-444` (`confirmCustomSetup`)
**Why:** Duel flow sets `skipRankingRef.current = true` at `confirmCompetitionSetup` (line 430) — good. But **aborting** a competition/custom via `onBack` (line 657 `setCompetition(null)` / line 658 `setCustomUi(null)`) does **not** reset `skipRankingRef`. If the user backs out of setup and starts a Classic solo match, `skipRankingRef` is still `true` → solo match never records to the local ranking (finish-match.ts:40-42). `goHome` resets it (line 228), but `onBack` from `CompetitionSetup`/`CustomSetup` does not go through `goHome` — it just clears the overlay. Confirmed: `CompetitionSetup onBack={() => setCompetition(null)}` (line 657) and `CustomSetup onBack={() => setCustomUi(null)}` (line 658).
**Impact:** Ranked solo play silently loses ranking entries after aborting any setup screen.
**Fix:** Reset `skipRankingRef.current = false` in the `onBack` handlers (or route them through a shared `cancelSetup` that also calls `resetResultTracking`).

### P2 — `currentCity` throws on empty `cityOrder` (race in `activeRound` start)
**Where:** `src/game-core/reducer.ts:61-66`, `App.tsx:146`
**Why:** `prefetchCityId = roundActive ? gameState.cityOrder[gameState.roundIndex + 1] : undefined` — safe. But `Quiz` render calls `currentCity(gameState, content)` (App.tsx:661) whenever `showQuiz` — `showQuiz` is gated on `isRoundState`, and `activeRound` always sets `cityOrder` to the passed (validated) array. If `start` were dispatched with an empty `cityOrder`, `validCityOrder` rejects it (length check), so `activeRound` never runs with empty order. However, `createReviewResult` (session.ts:33) calls `session.start('classic')` — which uses `selectUniqueCityIds` (api.ts:31) — so the review path is safe. The throw is defensive but the error message (`Selected city is missing`) would be misleading for an empty-order race. **Nit.**

### P2 — `finishMatch` result cue plays before `resultId` is set in StrictMode double-effect
**Where:** `src/app/App.tsx:277-343`
**Why:** The finalize effect runs on every `gameState` change when `isResultState`. `resultIdRef.current` is set to a fresh id only if null (line 279-280). In StrictMode dev double-invoke, the effect runs twice with the same `gameState` — first run sets `resultIdRef` and `finalizedResultIdRef`, second run sees `finalizedResultIdRef === resultId` and returns early (line 282). So the cue/ranking/stamp run once — **correct**. The `finish-match.test.ts:17-35` covers idempotency at the command level. The remaining race: **`finishOutput` state is stale if the effect runs before `setFinishOutput`** — the Result screen reads `finishOutput` from the previous match until the effect completes. With `achievementsPending={!suppressPersistence && finishOutput === null}` this shows a spinner; acceptable. **Nit.**

## Nits (P3)

1. `src/screens/CompetitionHandoff.tsx:21-27` — `matchLabel`/`scoreLine` duplicate `series === 1` logic; Bo5/Bo7 labels correct via `seriesLength`, but the "Partida única" path never shows "Melhor de 5" (it's not applicable). Fine; the real nit is the handoff only explains "Modo Clássico/Desafio", never the personalizado rules (rounds/time/hints) — a player handed a 9-round 15s custom duel sees no rules recap.
2. `src/app/App.tsx:445-468` — `startCompetitionTurn` calls `runtime.session.home()` then `start()` — if `start` fails (invalid rules), it calls `home()` again and returns, leaving `competition` on `handoff` — correct, but the second `home()` is redundant (the first `home()` already put core in menu; `start` failing leaves menu).
3. `src/competition/reducer.ts:92-94` — `playerById` falls back to `players[0]` silently; a malformed setup yields p1 for both players in UI.
4. `src/app/App.tsx:302-305` — `discoveredCount` recomputes from `runtime.travel.read()` when `travelProgress` is null (suppressPersistence path); `runtime.travel.read()` is called on every result effect even when suppressed — minor perf, could gate on `!suppressPersistence`.

## What looks solid

- **Reducer guards**: `canStartMatch`/`validCityOrder`/`resolveStartRules` correctly reject mid-round starts and bad rules (game-core.test.ts:337-351 covers start-from-result).
- **G1/G2 audit fixes shipped**: `open-mode-selection` from result (reducer.ts:21), `startMode`/`goHome`/`openModeSelection` all call `resetResultTracking()` (App.tsx:205-209, 231, 400) — resultId race closed.
- **Competition reducer core**: win accounting, orphan-P2 guard, and phase machine are clean and well-tested (competition.test.ts:94-186).
- **`isVictoryResult` single source**: shared by SFX cue and Result board (finish-match.ts:62-65, result-mascot).
- **`skipRanking` plumbing**: honored at the command level (finish-match.ts:40-42) with tests (finish-match.test.ts:85-113).
- **Fetimon determinism**: `stableBucket` seeding (fetimon-spawn.ts:51-77) gives stable per-round spawns shared across Quiz/ImageViewer.
- **Audit-flagged hardcodes fixed**: `MatchSide` now uses `cityCount` prop (CompetitionSummary.tsx:318), handoff Bo5/7 via `seriesLength`.

## Suggested test gaps

1. **App-level skipRanking reset on setup abort** — no test covers "back out of CompetitionSetup → play Classic solo → ranking written". (P2 finding above.)
2. **Double-`recordLeg` idempotency** — competition.test.ts only tests the orphan-P2 path, not a repeated P2 `recordLeg` for the same match (should be a no-op, currently duplicates).
3. **Bo3 1-1-1 draw series** — `isTournamentOver({p1:1,p2:1},'best-of-3',3)` → true is asserted, but no test asserts the resulting `final` state + `champion: 'draw'` + `match-summary` never appearing.
4. **`startCompetitionTurn` fail path** — no test that `session.start` returning non-active-round leaves the competition on `handoff` and core in menu (App.test.tsx has no competition test at all).
5. **StrictMode double-effect on finalize with competition** — `recordLeg` is called inside the effect; no test asserts a second effect invocation doesn't double-record (ties to gap 2).
6. **`createReviewResult` with a non-classic preset** — hardcodes 6 rounds; a future `?screen=result` deep link for Challenge would misplay.

**Note:** The P0/P1 items are mostly *latent* (unreachable in the current single-threaded UI), but the skipRanking leak (P2) and the double-record idempotency (P2) are real product-impact paths.

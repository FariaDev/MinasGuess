# Code review: tests / QA gaps

## Summary

The suite is genuinely strong at the bottom of the stack: the game-core reducer, session, finish-match command, and the competition state machine are well tested with no assertion/source contradictions found. Classic/Challenge solo play, layout viewports, a11y, share, and content matrix are thoroughly covered e2e with a clean pattern (seeded `Math.random`, Playwright fake clocks, `expect.poll` instead of sleeps).

The structural problem is at the **top of the stack**: the four post-beta surfaces you flagged — Competição, Personalizado, result→mode-selection, resultId reset — have **zero browser-level coverage** and thin integration coverage. `App.test.tsx` (the only full-integration harness) never touches competition, custom mode, or the result→modes navigation. E2E touches them only as button-existence checks. Several P0 flows are only proven at the pure-reducer level, which misses the App wiring where the real bugs live (per the audit docs in `docs/`, the result→modes flow was already broken once).

## Coverage holes (P0/P1 paths)

**P0 — Competição end-to-end (zero coverage anywhere above the pure reducer).**
- `App.tsx:426-491` — `confirmCompetitionSetup`, `startCompetitionTurn` (`home()` + `start()`), `recordLeg` on result effect (`:334-339`), `replayCompetition`, `continueCompetition` — **all untested**. `App.test.tsx` never clicks "Competição" (verified: zero matches).
- The `inCompetitionPlaying` branch feeding `finishMatch({skipRanking: true})` (`App.tsx:298`) is untested — the flag is only proven at the command level (`finish-match.test.ts:85`).
- `CompetitionHandoff.tsx` and `CompetitionSummary.tsx` have **no tests at all** (component or e2e) — handoff copy, scorelines, leg/match/final summaries, per-match log, draw handling, "Jogar de novo".
- `recordLeg` with a timeout result is untested (all `competition.test.ts` legs are `status:'completed'`), as is the `final` phase terminal state.

**P0 — Personalizado end-to-end.**
- Solo custom flow (`App.tsx:434-444`): CustomSetup → `startMode(rulesMode, rules, {skipRanking: true})` → match → result is untested at App and e2e level. `home.spec.ts:44-51` only asserts the buttons exist.
- Custom rules in a real browser: `cityCount` 3, `totalDurationMs` off, `maxHints` 1, `maxImages` 1 — none exercised e2e. Unit coverage of custom rules is good (`game-core.test.ts:173`, `:363`), but the reducer-level invalid-override rejection (`reducer.ts:68-71` → state unchanged) has **no test**.

**P0 — result→mode-selection.**
- The reducer transition is tested (`game-core.test.ts:353`), but **no UI dispatches it from Result** — verified: `Result.tsx` has zero matches for `open-mode-selection`/`onOpenModeSelection`; its only actions are replay/home/share. The `openModeSelection` handler (`App.tsx:397-406`, incl. `resetResultTracking` + `setCompetition(null)`) is only exercised via Home "Jogar agora". The deep-link `?screen=modes` (`App.tsx:715`) and `playFromCollection` (`:502-513`) paths are untested.

**P1 — resultId reset.**
- App-level ref dedupe (`finalizedResultIdRef` early-return, `App.tsx:282`) — the actual StrictMode/double-finish protection — is never integration-tested (the idempotency tests at `finish-match.test.ts:17,115` test the pure command, a *different* mechanism).
- `resetResultTracking` (`App.tsx:204-209`) is never asserted: no test verifies a second match gets a fresh `currentAttemptId`, or that replay/goHome clears it. Worse: **every App test injects a constant `resultId: () => 'integration-result'`**, so every match in the suite shares one id — a stale-id bug that merges two different results into one ranking entry would pass silently.
- `defaultResultId` fallback (`Date.now()`-based, `App.tsx:738-741`) is untested; `crypto.randomUUID` is never stubbed.

**P1 — ModeSelection layout contract.**
- **No contract test exists** — no snapshots in the repo, no CSS-module class assertions. `ModeSelection.test.tsx` asserts presence + `data-mode` + choice emission only. The 2×2 grid order (`01`–`04`), the `disabled` card branch (`ModeSelection.tsx:27-43`), and `onBack` are unpinned. The 2-column grid could collapse to 1 or reorder with zero test failure.
- Same for the setup screens: `canStart` gating (same-avatar disabled submit) untested in both `CustomSetup` and `CompetitionSetup`; `onBack` untested; only `single`/`best-of-3` formats covered.

**P1 — Result reveal / Result component.**
- The reveal interaction is only ever *skipped* e2e — every full-match spec calls `dismissResultReveal` (`tests/e2e/result-reveal.ts`); no test steps through the cards or presses Escape. Unit tests (`Result.test.tsx` skip/advance/preview, `result-reveal.test.ts`) cover the mechanics but **never the 450 ms `forceBoard` failsafe** (`Result.tsx:206-210`) and **nothing covers reveal a11y** (auto-focus, Enter/Space, Escape→skip, focus trap).
- `Result.test.tsx`'s `renderResult` helper hardcodes `ranking: null` and `currentAttemptId: null` — the entire ranking-list DOM (`displayEntries`, `isCurrent`, `isOutOfBand`, "fora do Top 5", `Result.tsx:506-518`) is **never rendered or asserted** in any test. Pending/waiting phases never exercised.

## Misleading or weak tests

1. **Loose OR-assertion that pins nothing** — `Result.test.tsx:94`:
   ```js
   expect(screen.getByText(/Prévia visual|Registrando tentativa local/)).toBeInTheDocument()
   ```
   Passes under both ranking states. It also hides a **real messaging bug**: for a Personalizado solo match, `ranking` is deliberately `null` (`skipRanking:true`), `previewMode` is `false` — so `Result.tsx:518` renders "Registrando tentativa local…" for a match that will never be recorded. Wrong copy, unpinned by any test.

2. **Constant `resultId` across all App integration tests** — masks stale/duplicate-id and reset bugs; the exact behavior of "a new match must get a new ranking entry" is unprovable from the suite as written.

3. **The frozen-clock session tests** — `session.test.ts` uses `clock: { nowMs: () => 0 }`; the tick/drain path is only exercised via `reduceGame` with explicit `atMs`. Drift between the App's 50 ms interval and a slower/faster `Date.now()` (the double-drain class of bug fixed at `App.tsx:346`) is invisible to the suite because injected clock and state stay consistent by construction.

4. **E2E against Vite dev, not the built artifact** — `playwright.config.ts` `webServer` runs `npm run dev`; `qa:local` builds first, then tests something else. `reuseExistingServer: !process.env.CI` also silently reuses a stale local server on 4173.

5. **Screenshot specs are capture-only** — `challenge-visual`, `phase-9-polish`, `visual-prototypes` emit PNGs with zero pixel assertions (`toHaveScreenshot` never used). Their layout assertions en route are real, but the "visual" claim is unverified.

6. **Weak/presence-only spots** — `foundation.spec.ts` "loads the Home visual prototype" (single heading assertion); `cross-browser.spec.ts` (one answer, no result state); `home.spec.ts:44-51` modes screen check (existence only).

7. **`all-cities-content.spec.ts` is the flake hotspot** — 8 seeds × 6 rounds × 2 projects with real asset loads, 150 s timeout, **zero retries** configured anywhere, running concurrently with other files on one dev server.

8. **The `__MINASGUESS_FETIMON_SPAWN_PERCENT__` window hook** (`collection.spec.ts`) is a global contract with no architecture test pinning it — if renamed/removed, tests silently fall back to the ~22% roll and flake. No `src/test/architecture.test.ts` pin exists (grep found no fetimon references there).

## Recommended new tests (ordered by ROI)

1. **App-level competition integration test** (highest ROI by far): click Competição → CompetitionSetup → confirm → handoff renders ("Vez de Queijim") → P1 match → result → `recordLeg` fires, local ranking key empty (`skipRanking` wiring proven) → handoff P2 → P2 match → final screen with champion. Assert one fresh `resultId` per leg.
2. **App-level custom-mode integration test**: CustomSetup with `cityCount 3`/15 s/1 hint/1 photo → match has 3 rounds, 1 hint button, 1 photo → result shows `ranking` null path (and pins the "Registrando tentativa local…" copy — decide if it should say "Sem ranking" instead).
3. **Result-screen navigation test**: render App → complete match → assert Replay/Home; then add the missing "Escolher modo" control to Result (feature gap, not just test gap) and test result→modes → start a new match → assert fresh `currentAttemptId` and no stale result.
4. **resultId lifecycle test**: `resultId: () => incrementing()` — complete two matches, assert two ranking entries; replay → fresh id; goHome → fresh id; re-render same result state twice (StrictMode double-invoke) → one ranking entry.
5. **`CompetitionHandoff`/`CompetitionSummary` component tests** (currently zero): handoff copy for single vs best-of-3, "Troquem de vez", leg/match/final summary rows, draw avatars, "Jogar de novo".
6. **Reducer edge tests**: invalid `MatchRules` override rejected at `start` dispatch; `finish` before final round no-op; `start` with invalid `cityOrder` (wrong length/duplicates/unknown); `start` mid-round no-op; `home` mid-match. Cheap, all currently untested.
7. **Result unit tests with a real `RankingProjection`** + `currentAttemptId` set: top-5 list, out-of-band "fora do Top 5" row, pending/waiting phases, plus reveal a11y (focus, Escape) and the 450 ms `forceBoard` failsafe with fake timers.
8. **ModeSelection layout contract test**: assert 2×2 grid structure (`01`–`04` order), disabled-card rendering branch, `onBack` → home.
9. **`skipRanking` + audio combination** in `finish-match.test.ts` (cue still plays while ranking is null) and `skipRanking` with `storage: null`.
10. **e2e `custom.spec.ts`**: a 3-city custom match in browser asserting round count, hint cap, and result copy — plus one e2e stepping through reveal cards instead of skipping.
11. **Config hardening**: `retries: 2` in `playwright.config.ts`, pin `workers`, run e2e against `vite preview`/built output, pin the Fetimon window hook in an architecture test.

## What is already well covered

- **Reducer state machine** (`game-core.test.ts`): full Classic/Challenge walks, speed bonus math (verified exact), timeouts mid-round and during feedback, final-round freeze, custom MatchRules end-to-end, rules validation, `open-mode-selection` legality, replay/home, start-from-result (competition next-leg pattern).
- **Competition pure logic** (`competition.test.ts`): complete handoff→P1→leg-summary→P2→final walk, best-of-3 to two wins, draws, `winsNeeded`, champion, illegal-transition and orphan-P2-leg guards. This layer is solid — it's the wiring above it that's naked.
- **finish-match command** (`finish-match.test.ts`): idempotency across ranking/stamp/audio, result-cue mapping, per-mode ranking keys, `suppressEffects`, `skipRanking` (ranking null + stamp/achievements still persisted), once-per-resultId achievements.
- **Component forms** (`CustomSetup.test.tsx`, `CompetitionSetup.test.tsx`): confirm payloads with exact `buildMatchRules` output, duel best-of-5, avatar exclusivity.
- **Result presentation** (`Result.test.tsx` + pure helpers): victory/defeat/timeout/perfect treatments, mascot + title + SFX bands, travel-stamp seals, share fallback chain (native→clipboard→manual), reveal step builder incl. `reduceMotion` collapse, spoiler-free share payload.
- **E2E**: deterministic full Classic/Challenge matches at every viewport, timers via fake clock, localStorage key separation, Fetimon spawn + keyboard discovery + persistence, city-notebook navigation/focus, 30-city content matrix, axe a11y across 6 screens, share fallbacks in-browser, overflow/touch-target/reduced-motion contracts.
- **Hygiene**: zero `waitForTimeout`/fixed sleeps in e2e; per-test isolated contexts; seeded randomness; unit tests use real components/reducer (no shallow rendering, no mocked reducers).

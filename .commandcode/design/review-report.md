# Command Code design review

- **Project:** MinasGuess
- **Surface:** Result prototype, Carimbo (`?screen=result&prototype=board&variant=carimbo`)
- **States reviewed:** `perfect`, `mixed`, `timeout`
- **Mode:** `/design review`
- **Register:** Product, post-match
- **Work pattern expected:** Decide — how did I do, then play again
- **Date:** 2026-08-23
- **Score:** 34 / 50
- **Verdict:** Block

## Gut reaction

This now looks like a result, not a passport album: the match title is visible, the rectangular `MINAS GERAIS / score / MG` stamp is the hero artifact, and `Jogar novamente` is the clear primary action.

The remaining read is less decisive than it should be. The route is still a six-card gallery between the verdict and the action, the cream stage has more empty paper than content, and the local ranking looks like two bordered result records rather than a ranking. At 320px, the stage and route are wider than the content column and are visibly cut off.

## Prompt invariants

| Invariant | Observed |
|---|---|
| Name | MinasGuess is present through the navbar image lockup |
| Category | Result is visible immediately through `Resultado`, the performance title, score stamp, and match caption |
| User | Player who just finished the route and needs a fast read on performance |
| Job | Decide: understand the result, then play again |
| Artifact | The match: performance title, score, elapsed time, route evidence |
| Evidence | Score, hits, one-line duration, route outcomes, and match discoveries |
| Drift to refuse | A route gallery, an empty poster-like stage, or a generic score dashboard |

## Lens scores

| Lens | /10 | Key finding |
|---|---:|---|
| First impression | 7 | The match ending is clear now, but the oversized paper stage delays the next decision |
| Hierarchy | 6 | Title and stamp both compete as focal points; the route still carries too much mass |
| Color voice | 8 | Gold, mata, barro, and cream stay within the established MinasGuess language and distinguish timeout |
| Type voice | 7 | The display title is a real improvement; the title, score, route labels, and ranking still need a cleaner three-level cadence |
| Interaction feel | 6 | The CTA and focus states are solid, but the route/action order, ranking scan, motion stack, and narrow overflow reduce confidence |
| **Total** | **34** | |

## Primary flow walkthrough

1. **Arrival:** The player sees `Resultado · Clássico`, `Queijim Supremo` / `Conhecedor das Praças` / `Tempo esgotado no caminho`, a rectangular match stamp with `MG`, the score, the mascot, and a single-line performance caption. This answers the basic result question.
2. **Proof:** The `Rota desta partida` section presents six equal photo cards with city names and outcome marks. In `perfect`, all marks are checks; in `mixed`, checks and crosses are visible; in `timeout`, checks, crosses, and dashes communicate the unfinished route.
3. **Discovery:** Perfect and mixed place the Fetimon or `FALA` discovery inside the stage. Timeout correctly has no discovery strip.
4. **Decision:** `Jogar novamente` appears only after the route gallery. The action is clear, but the player must pass through an Explore-like block before reaching the Decide close.
5. **Comparison:** `Ranking local` appears below the action and links. Its two rows show useful score, hits, and time, but read as current/prior result cards rather than a consistently scannable ranking.

## Findings

| # | Severity | Discipline | Location | Before | After | Why |
|---:|---|---|---|---|---|---|
| 1 | **HIGH** | Responsive | `src/screens/result-prototype/ResultPrototype.module.css:1213-1219` and `.stage` / `.carimbo` sizing at `:246-257` | At 320px, `.stage` and the route resolve to about `337px` wide inside a `288px` content column. The measured right edge is `353px`; the viewport ends at `320px`. | Make every Carimbo grid item shrink to the available column (`min-width: 0; max-width: 100%; box-sizing: border-box`) and make the seal/mascot pair wrap or use fluid widths that never exceed the stage. Verify the full result at 320px with no clipped score, mascot, cards, or controls. | This is a ship blocker: content and the result artifact are out of reach at the required narrow viewport. |
| 2 | **MEDIUM** | Surface | `src/screens/result-prototype/ResultPrototype.tsx:246-265`; `.houses` at `ResultPrototype.module.css:497-586` | `Rota desta partida` is six equal photo cards with equal visual weight, placed before `Jogar novamente`. It still asks the player to browse a gallery to close the match. | Keep the route as compact match evidence: reduce photo/card mass, make outcome and city scan first, and put the replay action directly after the verdict/proof. Preserve optional route detail without making six houses the dominant second act. | The page now claims a match result, but its largest supporting block still behaves like Explore. That weakens the Decide pattern. |
| 3 | **MEDIUM** | Layout | `.stage` at `src/screens/result-prototype/ResultPrototype.module.css:248-257`, with the no-discovery path in `ResultPrototype.tsx:244-245` | The cream stage is much larger than its content. On desktop, title, stamp, mascot, and caption occupy a compact central area while broad cream fields remain above, beside, and below them; timeout makes the unused field especially apparent. | Preserve the cream paper, but make the stage content-sized or compose the title, match stamp, mascot, caption, and optional discovery into a tighter intentional block. The no-discovery timeout state should not retain a large empty poster field. | The background is on-brand; the amount of unused surface makes the result feel unfinished and dilutes the claim. |
| 4 | **MEDIUM** | Type | `src/screens/result-prototype/ResultPrototype.tsx:221-243`; `.runTitle`, `.seal strong`, and `.scoreNote` at `ResultPrototype.module.css:262-275`, `:363-400` | `Queijim Supremo` is a strong display heading, but the score is also a large gold display focal point and both sit in the same visual register. Supporting labels inside the stamp and the route/ranking text then drop sharply to small utility sizes. | Keep the performance title as the single display heading, make the stamp score clearly supporting proof rather than a second headline, and establish an explicit cadence: title → score/caption → route and ranking detail. Keep the existing display type and palette; change relative scale and emphasis, not brand. | The page communicates the pieces, but not one unmistakable reading order for “how did I do?”. |
| 5 | **MEDIUM** | Surface | `src/screens/result-prototype/ResultPrototype.tsx:472-492`; `.rankBoard` at `ResultPrototype.module.css:1055-1145` | `Ranking local` contains two bordered rows labelled `Tentativa atual` and `Registro 2`. Position, score, hits, and time are present, but the rows look like two result cards and the metrics do not form stable ranking scan columns. | Present the same local-only data as a compact ruled scoreboard with aligned position, result, hits/time, and score lanes; keep `Tentativa atual` visibly highlighted and retain the preview disclaimer. Do not add accounts or a global ranking. | The current content is valid, but the visual artifact does not look like the thing it names, so comparison costs effort. |
| 6 | **MEDIUM** | Motion | `ResultPrototype.tsx:220-245`; `ResultPrototype.module.css:15-20`, `:260`, `:328`, `:478-527` | A perfect entrance combines paper movement, a 1.15s stamp slam, score tick, 14 burst particles, staggered discovery drop, and six staggered route-card entrances. In the initial mixed capture, later route cards were still visibly washed out while the result was already available. | Use one expressive stamp entrance as the match-ending gesture. Keep the score and route immediately legible; make secondary evidence static or use a short, low-amplitude settle. Preserve the existing reduced-motion rules. | The motion is branded, but the current stack exceeds the surface’s one-gesture budget and temporarily weakens the proof the player needs to decide. |

## Cognitive load / risk

**High.** The core claim is much clearer than the previous direction, but the narrow overflow is a direct access failure and the normal desktop path still spends too much attention on the route before the action.

- **PASS:** Rectangular match stamp uses `MG` rather than a city identity; performance title is now display-sized; caption is one line; timeout uses clay and no celebration; `Jogar novamente` is a clear verb.
- **PASS:** Navbar uses the existing image lockup; palette stays within `#DDA729`, `#24382F`, Folha, cream, and clay state treatment.
- **WATCH:** The route remains visually dominant, the cream stage has dead mass, and the local ranking needs stronger scan structure.
- **WATCH:** The entrance motion can hide route proof briefly and uses several simultaneous expressive beats.
- **FAIL:** At 320px, the stage and route are wider than the content column and are clipped at the right edge.

## What’s working

- **The match artifact is repaired.** `MINAS GERAIS`, score, and `MG` make the stamp belong to the match instead of to the first correct city.
- **The result title has the right semantic weight.** The performance label is the `h1` and is readable before the player studies the route.
- **State language is legible.** Perfect, mixed, and timeout use text, outcome marks, mascot pose, and clay/gold treatment rather than relying on hue alone.
- **The close has a correct primary verb.** `Jogar novamente` is the dominant action, while sharing, home, and collection remain secondary text actions.
- **Focus treatment holds up in the inspected controls.** Buttons, links, and the state select received visible focus outlines in the focus smoke check.

## Next modes, ordered

1. `/design responsive` — remove the 320px min-content overflow before visual polish.
2. `/design relayout` — compress the route into proof and move the Decide close closer to the verdict.
3. `/design typeset` — make title → score → detail a single explicit type ladder.
4. `/design surface` — make the existing local data visibly behave as a ranking without expanding scope.
5. `/design motion` — reduce the entrance to one expressive stamp beat and immediately readable proof.

## Considered but rejected

| Location | Candidate | Rejected because |
|---|---|---|
| `.stage` cream background | Replace the paper with a photo, pattern, or new brand color | The cream paper is a valid MinasGuess surface. The issue is unused quantity and composition, not the material. |
| Match stamp, score treatment, mascot, and `FALA` mark | Reopen the removed balloons, gold pills, circular score, or figure/secret language | The supplied owner feedback is already reflected and reads better. These are not remaining findings. |
| `.rankBoard` | Add accounts, a global ranking, or promote Collection | Those are explicitly out of scope and would not solve the local comparison artifact. |
| Route cards | Move the route to Maps or another destination | The match needs its own route evidence; changing product scope is not the fix. |
| Official Result, Folha, Rota, and Pablo journey | Audit or redesign adjacent surfaces | The requested review is limited to Carimbo; those surfaces are out of scope. |

## Verification

### Ran

- Opened `http://localhost:5173/?screen=result&prototype=board&variant=carimbo&state=perfect` at desktop and mobile widths.
- Opened the same surface for `state=mixed` and `state=timeout` at desktop and mobile widths.
- Captured and inspected settled and entrance views for the result stage, route, discoveries, actions, and local ranking.
- Checked 320px geometry: viewport `320px`, result content column `288px`, Carimbo stage and route approximately `337px` wide, right edge approximately `353px`.
- Inspected source for title, stamp, route, ranking, responsive sizing, and animation declarations in `ResultPrototype.tsx`, `ResultPrototype.module.css`, and `result-prototype-model.ts`.
- Focus smoke check on navbar button, variant links, state select, fanfare, replay, share, home, and collection controls; visible focus outlines were present.

### Not verified

- A full physical keyboard walk including route reading order and screen-reader announcements.
- Runtime emulation of `prefers-reduced-motion: reduce`; the CSS rule was inspected and visibly removes the relevant animations in source.
- Touch-device hit-target feel on physical hardware.

## Verdict

**Block.** The 320px overflow is a HIGH responsive failure: the result stage and route extend beyond the viewport. After that is corrected, the Carimbo direction still needs focused Decide work: route-as-gallery, oversized empty cream, competing type focal points, ranking that does not look like ranking, and an over-budget entrance sequence. The direction is not a redesign candidate; it needs a responsive pass followed by composition, type, surface, and motion refinement.

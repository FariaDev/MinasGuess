# Code review: design / CSS / responsive

## Summary

Strong system overall: the offset-ink-shadow language is consistent, the local color alias blocks (`--paper/--ink/--sun/--clay`) are applied uniformly across new screens, and every screen has explicit `overflow-x` handling with no nested-scroll traps in the Competition flow. The z-index stack is mostly coherent. The remaining issues are concentrated: one real stacking bug (sticky header vs. hint sheet), one real overflow bug (Home `100vw` bleed), three contrast pairs that miss AA, `ModeSelection` still relies on duplicated media blocks that are starting to fight each other, and a shadow-radius-family inconsistency between the Competition screens and the rest.

## Must fix

1. **Sticky quiz header overlaps the hint sheet (z-index 20 vs 450)** — `src/screens/Quiz.module.css` `.header` (line 807, `z-index: 20`) and `.hintSheet` (line 942, `z-index: 450`), both inside the same stacking context (`.screen`). Why: the mobile bottom sheet can scroll under the sticky header's backdrop — two "surface" layers fighting. The fix is one line: `z-index: 450` → `z-index: 30` in the `@media (max-width: 42rem)` `.hintSheet` block. Viewports: ≤42rem. Extra: the `.header` has no `backdrop-filter` on mobile (only `.navbar` in Home does), so a blurred backdrop behind the sticky header would also help polish.

2. **Home horizontal bleed on mobile** — `src/screens/Home.module.css` `.page` (line 9: `width: 100vw; margin: calc(-1 * var(--safe-block)) calc(50% - 50vw) calc(-1 * var(--space-6));`). Why: `width: 100vw` overflows on iOS Safari (visible scrollbar) and desktop scrollbar widths (classic ~15px bleed). This is the standard "full-bleed" trick and it's fragile. Viewports: ≤1024px, worst on iOS and Windows. Fix: `overflow-x: clip` on `.page` (already set), and switch to `inline-size: 100%; margin-inline: auto;` or use `clamp` with `scrollbar-gutter` — simplest is `width: 100%` + `min-width: 0` + keep the negative margins only for the vertical bleed, or wrap in `overflow-x: clip` on the shell.

3. **Contrast: muted text on dark surfaces fails AA** — `src/design-system/tokens.css` `--color-text-muted: oklch(0.858 0.026 89.229)` and `--color-mode-copy: oklch(0.886 0.025 89.224)` (lines 50, 52). Used in `Primitives.module.css` `.answerCopy small` (line 54) — near-white text on the near-white page background is ~1.9:1, and it's the only remaining "light-on-light" token. The ink-on-papel tokens were already elevated ("Tinta elevada para não pesar as superfícies" — good), but these two were left behind. Fix: make `--color-text-muted` a green-tinted ink (e.g., `oklch(0.36 0.073 161)` — the `--color-ink` value) and drop `--color-mode-copy` or point it at `--color-folha`. Only `Primitives.tsx` uses them.

4. **`--color-content-on-dark` / `--color-route` on forest is below AA** — `src/design-system/tokens.css` `--color-content-on-dark: var(--color-chalk)` (line 46) and `--color-route: var(--color-latao)` (line 38) used in `Credits.module.css` `.sourceSummary span` (line 208) and `.sourceSummary strong` (line 202). chalk on forest is ~2.2:1; brass on forest ~2.1:1. These are decorative-ish stat labels, but WCAG still counts. Fix: `--color-content-on-dark: var(--color-papel)` (full chalk) or add a dedicated `--color-content-on-dark-strong` for the important numbers.

5. **`ModeSelection` duplicated media blocks are now fighting** — `src/screens/ModeSelection.module.css` has THREE `@media (max-width: 45rem)` blocks (lines 262, 339, 392) plus a `@media (max-width: 24rem)` and `@media (max-height: 45rem)`. The second block (339) overrides the first (262) with different paddings, radii, and shadows, and the `(max-height: 45rem)` block partially re-overrides both. Result: the mobile card has `border-radius: 18px` while desktop has `28px` — inconsistent with `CompetitionSetup`'s `20px` and `Home`'s `28px`. This is fragile and hard to reason about. Fix: collapse the three 45rem blocks into one, keep the mobile card radius at `20px` (matching the decisionCard), and merge the height-constrained tweaks into a single `(max-width: 45rem) and (max-height: 45rem)` block.

## Should fix

6. **`ModeSelection` cards still risk clipping the floating number badge** — `src/screens/ModeSelection.module.css` `.number` (line 155: `inset: -1.35rem 1.35rem auto auto`) inside `.card` (line 128: `border-radius: 28px`), and `.grid` (line 116: `padding: 1.35rem 0.35rem 1.25rem`) provides the clearance, but only barely. The `grid` has `max-height: none` + `overflow: visible` at mobile, yet the `.card` itself is `position: relative` with no `overflow` — if the card content grows (long titles), the badge can overlap the card above. The `:hover` translate(-2px,-2px) plus 11px shadow also pushes cards into each other. Viewports: all, worst at ~45rem. Fix: raise `.grid` padding to `2rem` top, or give `.card` `overflow: clip` won't work with the absolute badge — so bump the grid gap or use `scroll-margin` / `padding-block-start` on the badge.

7. **`.screen[data-screen="modes"]` in App.module.css has contradictory overflow** — line 36: `overflow-x: clip; overflow-y: visible;`. With `overflow-x: clip` and `overflow-y: visible`, the computed `overflow-y` becomes `auto` (spec: if one axis is `clip`/`hidden` and the other is `visible`, the visible one is treated as `auto`). So the shell can scroll unexpectedly, or worse, the ModeSelection screen's own `overflow-y: auto` (line 16) creates a nested scroll context. Fix: set the shell to `overflow: clip` (both axes) and let the inner screens own scrolling, or `overflow: visible` and let the page scroll. Current state is a latent double-scrollbar.

8. **`ModeSelection` mobile `.facts` grid is unstable at 320px** — `@media (max-width: 24rem)` (line 321) sets `.facts { grid-template-columns: 1fr; }` but the later `@media (max-width: 45rem)` block (line 375) sets `repeat(3, minmax(0, 1fr))` — and since 24rem is narrower, the 45rem block wins and re-establishes 3 columns at 320px. The `@media (max-width: 22rem)` block (line 398) then sets it back to 3 columns explicitly, so the 1fr intent is dead code. Fix: delete the 24rem `.facts` rule and the 22rem duplicate, or scope the 3-column layout to `min-width: 24rem`.

9. **`CompetitionSummary` duel/compare at 320px** — `@media (max-width: 40rem)` (line 456) collapses `.duel` to 1 column but `.compare` only collapses at `@media (max-width: 24rem)` (line 481). At 360px, `.compare` is 3 columns (`1fr auto 1fr`) — the VS badge + two player scores in ~320px fits but is tight with long names; `.playerScore strong` (line 195) has no `overflow-wrap` so a long name can force overflow. Fix: add `overflow-wrap: anywhere` (or `min-width: 0` on the cells) to `.playerScore`, and consider collapsing `.compare` at 40rem too.

10. **Result reveal scrim `min-height: 100dvh` duplicate** — `ResultReveal.module.css` line 27-28: `min-height: 100dvh; min-height: 100svh;`. This is fine as a fallback pattern, but `.overlay` also has `inset: 0` + `position: fixed`, so the min-height is redundant and can cause a taller-than-viewport scrim if content overflows (the `dialog` has `max-height` but the flex container centers; on short screens the card + actions can exceed and the scrim grows with no scroll affordance inside). Fix: `min-height: 100svh` only, and add `overflow-y: auto` to `.overlay` so short viewports can scroll the card.

11. **`Home` hero `min-height: calc(100svh - 5rem)`** — `Home.module.css` line 131. Fine on mobile where navbar is ~4.25rem, but at ≤42rem the navbar `min-height: 4.25rem` while the hero subtracts a hardcoded 5rem, so there's ~0.75rem of negative slack on some phones. Minor: `calc(100svh - 4.25rem)` at mobile, or just `min-height: 100svh` and let padding handle it.

12. **`Quiz` `.decisionCard` at `@media (min-width: 62rem)` has `overflow: hidden`** — line 765. The hint sheet is `position: absolute` inside the decision card's `overflow: hidden` context (`.decisionCard` is `overflow: auto` at base, `hidden` at ≥62rem). The hint sheet's shadow (7px offset) and any focus rings can clip. It's intentional to hide scrollbars on desktop, but verify the hint sheet is fully visible at 62–90rem — it likely is since it's positioned bottom-right, but the 7px offset shadow may clip at the right edge. Fix: `overflow: clip` instead of `hidden` (keeps scrollbar hidden but doesn't clip the shadow).

## Nits

13. **`--radius-*` family inconsistency** — `CompetitionSetup` chips are `12px`, `CompetitionSummary` stats `14px`, `ModeSelection` cards `28px` (desktop), `CompetitionSetup` cards `20px`, `ResultReveal` cards `24px`. The token scale defines `--radius-card: 1.25rem` but screens hardcode. Not a blocker — the offset-shadow style is doing the heavy lifting — but standardizing card radius to a token would tighten the system.

14. **`.hintSheet` on mobile is `display: block` but desktop is `grid`** — `Quiz.module.css` line 941 (`display: block`). The inner `> div:last-child` (line 966) re-applies `display: flex` so it works, but `display: block` loses the gap rhythm. Minor.

15. **`Quiz` `.header` sticky uses `margin-inline: -0.25rem`** — line 815. Combined with `padding: 0.25rem` it creates an asymmetric edge (right side has 0.25rem more). Cosmetic at 360px.

16. **`CollectionNotice` `z-index: 400` vs `ResultReveal` `z-index: 50`** — a notice can fire while the reveal is open (e.g., finish-unlock during the reveal? No — finish unlocks skip the toast, but a Fetimon catch in the last round can queue one). If a notice shows during the reveal, it will paint above the scrim (400 > 50). Likely fine (it's a toast), but confirm it's intentional.

17. **`.duelWins` / `.duelStats dd` use `font-size: 2rem` + `tabular-nums`** — good; but `.matchScore` `1.25rem` with no `white-space: nowrap` inside a `grid-template-columns: auto 1fr auto 1fr` row can squeeze names. `.matchName` has ellipsis, so it's handled.

18. **`.photoFrame` at mobile removes the border (line 847) but keeps `box-shadow: 0 0.75rem 1.5rem`** — the shadow on a borderless frame reads as a floating card; fine, but the shadow color `color-mix(in oklch, var(--quiz-ink) 18%, transparent)` on the limestone background may look muddy on OLED. Nit.

19. **`CompetitionHandoff` `.panel` `margin: auto` inside `grid-template-rows: auto minmax(0, 1fr)`** — the panel is centered vertically, but the header takes `auto` and there's no `align-self` on the panel; it works, but if content overflows (long tip text at 320px), `margin: auto` can push it off-screen. Test at 320px with the longest tip string.

20. **`.confetti` z-index 4 in Result vs `.confetti` `position: fixed`** — it's below the reveal overlay (50) and above the board content, but during the reveal phase the board is unmounted, so confetti never shows during the reveal. If the reveal is skipped, confetti still fires behind it. Cosmetic.

## Solid

- The offset-ink-shadow language (`box-shadow: 3px 3px 0 var(--ink)` etc.) is applied consistently across all new screens with proper hover/active states (translate + shadow shrink).
- `env(safe-area-inset-*)` is handled everywhere — headers, footers, sticky bars, dialogs, the mobile hint sheet, and the notice toast.
- No nested-scroll traps in the Competition flow — `.body` is `overflow: visible` and the sticky `.footer` uses a gradient fade, exactly right.
- `prefers-reduced-motion` is honored everywhere, including `.confetti { display: none }` in Result.
- The quiz `.decisionCard` `overflow: auto` (desktop) with `data-settling` handling is thoughtful.
- The `.photoCuriosity` mascot positioning with `pointer-events: none` and `filter: drop-shadow` only on the left/up is precise.
- `overscroll-behavior-inline: contain` + `scroll-snap` on the Collection carousels is correct.
- `text-wrap: balance`/`pretty` usage on headlines and descriptions is consistent.
- Focus rings are visible on every interactive element (3px solid clay/brass).

## Visual QA checklist (manual)

- [ ] **320px, quiz**: open hint sheet → scroll → sheet must not slide under the sticky header (Must-fix 1). Verify the sheet's rounded top corners and handle.
- [ ] **360px, quiz**: sticky header + timer row — confirm the two-column timer doesn't wrap ugly; check the `margin-inline: -0.25rem` edge.
- [ ] **Home at 375px and 1024px**: horizontal scroll must be absent (Must-fix 2). Check the clue viewer, mascot, and `modeStops` snap carousel edges.
- [ ] **ModeSelection at 320/360/390px**: badges (`.number`) not clipped, cards not colliding on hover; check `.facts` at 320px (Must-fix 8).
- [ ] **CompetitionSetup at 360px**: sticky footer covers the last player card? The `width: calc(100% + 2 * max(1rem, 5vw))` bleed — verify no gap between footer and screen edge.
- [ ] **CompetitionSummary at 360px**: duel cards + VS badge fit; long player names don't overflow `.playerScore` (Should-fix 9).
- [ ] **Result reveal at 320px and 480px height**: card + actions fit without the scrim growing; skip/advance buttons reachable.
- [ ] **Result board at 360px**: collapsed panels (`[data-mobile-expanded="false"]`) show the toggle correctly; the absolutely-positioned header title doesn't overlap the toggle.
- [ ] **Collection at 320px**: the 3-row stamp carousel (8rem rows) — verify seals/names aren't clipped and snap works.
- [ ] **Contrast spot-check**: `.answerCopy small` (muted) on paper, `Credits` `.sourceSummary` numbers on forest — Must-fix 3 & 4.
- [ ] **Notice toast over reveal**: catch a Fetimon in the last round → finish → does the notice appear above the reveal scrim? (Nit 16 — confirm intent.)
- [ ] **Landscape phones (height ≤ 400px)**: quiz header + board + decisionCard — no nested scroll; the `(min-width: 43rem) and (max-height: 48rem)` compact block should kick in.
- [ ] **prefers-reduced-motion**: every screen has `animation: none` — verify no lingering transform transitions on hover states.
- [ ] **Keyboard**: tab through ModeSelection, CompetitionSetup chips, Quiz hint sheet, Result reveal — focus rings visible and not clipped by `overflow` (check the hint sheet on desktop, Should-fix 12).

The two I'd fix before shipping are the sticky-header/hint-sheet z-index and the Home `100vw` bleed; the contrast tokens and the ModeSelection media-block merge are the next tier.

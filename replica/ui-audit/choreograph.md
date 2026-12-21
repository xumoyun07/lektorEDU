# choreograph — lektor EDU

Read-only audit of `web/src` against the live build (http://127.0.0.1:5174). No source changes.

**Verdict: no choreography violations.** There are no groups of elements entering together, no staggers, no sequences, and no multi-layer entrances to cut. The app has exactly three motion rules (`.btn` press 120ms, `.progress` width 200ms, `.dot` pulse 1.4s infinite). The only multi-part moment is recording, where a label's width moves a sibling every second. The right move is to keep the question flow still, not to add choreography.

## Inventory (Workflow step 1)

| Event | Elements in motion | `file:line` |
| --- | --- | --- |
| Answer → next question | progress bar grows; new question content replaces old instantly | `Attempt.tsx:69-73`, `styles.css:85` |
| Press "Next question" | button label changes to "Saving..." | `Item.tsx:184-186`, `Attempt.tsx:33-35` |
| Recording starts | dot pulse starts; elapsed timer starts ticking | `Recorder.tsx:36-40`, `Recorder.tsx:155`, `styles.css:102-103` |
| Seconds roll over while recording | "Stop (Ns / 30s)" widens, "Take a photo" moves | `Recorder.tsx:154-163` |
| Stop recording | dot/timer unmount; "Saving your answer..." appears; audio player appears later | `Recorder.tsx:60-78`, `Recorder.tsx:130-136`, `Recorder.tsx:153-173` |
| Route, tab, option, admin form open/close | nothing moves | `App.tsx:153-172`, `Auth.tsx:49-52`, `Admin.tsx:169-173`, `Item.tsx:77-87` |

## Part 1 — Timeline

**Event A: answering a question (25x per run).**

| Element | Role | Starts | Duration | Motion | Relationship |
| --- | --- | --- | --- | --- | --- |
| New question content, `ItemView` remount (`Attempt.tsx:73`) | Lead | new-item commit | 0ms | none — appears in place | Static; the bar carries the change |
| `.progress > span` (`Attempt.tsx:70`, `styles.css:85`) | Support | same commit | 200ms | width grows one step (about 4% of 25) | Together with the swap |
| Next button label (`Item.tsx:184-186`) | Support | on click | 0ms | text swap, "Next question" → "Saving..." | Together with the request; no motion |

**Event B: recording a speaking answer.**

| Element | Role | Starts | Duration | Motion | Relationship |
| --- | --- | --- | --- | --- | --- |
| `.dot` pulse (`styles.css:102-103`) | Decoration (status) | `state === 'recording'` (`Recorder.tsx:83`) | 1400ms loop | opacity 1 → 0.35 → 1 | Together with timer |
| Elapsed label (`Recorder.tsx:155`) | Support | same start | every 1s | text only, but widens Stop and shifts its neighbor | Together with dot; width not held still |
| "Saving your answer..." (`Recorder.tsx:158`) | Support | on stop | 0ms | hard cut replacing dot + buttons | Together with upload start |

Budget: Event A's group finishes in 200ms (<300ms). Event B has no one-shot sequence; its only continuous motion is the status loop. No pair needs Sequence, and no stagger is warranted.

## Part 2 — What doesn't move, and why
- **Question content on Next** (`Attempt.tsx:73`, `Item.tsx`): 25 swaps per run is a high-frequency surface; an entrance or stagger would add delay to every answer. The progress bar alone acknowledges the change. (One entrance per container is already satisfied by having none.)
- **Route swaps** (`App.tsx:153-172`): no page transition; navigation inside a task app should be instantaneous.
- **Tabs** in `Auth.tsx:49-52` and `Admin.tsx:169-173`: `aria-selected` swaps instantly; no sliding indicator or content crossfade — they are keyboard-reachable and repeated often.
- **Options** (`Item.tsx:77-87`), **admin create form** (`Admin.tsx:185-217`), **delete confirmation** (`Settings.tsx:127-142`): conditional render with no entrance. Staggering any of these would turn one click into a queue.
- **Scoring wait card** (`Result.tsx:102-111`): the 60% bar is static. No real progress is known; do not add an indeterminate loop or count-up there.

## Part 3 — Feel check
Not decidable from code: (1) whether the 200ms bar step reads as feedback tied to the click or as a late afterthought — it begins when the new item commits, so network latency sits between the click and the movement; (2) whether the 1.4s pulse reads as "recording live" or as noise next to the timer. Scrub a 60fps screen recording around: click "Next question" → "Saving..." → new question + one bar step (expect exactly one movement, no trailing entrance), and around Stop → "Saving your answer..." (expect a clean simultaneous cut, no lingering pulse). Playwright confirmed only these elements animate; no video was captured and no real phone was used.

## Top 3 fixes
1. **Stop-button jitter**: move the elapsed time out of the Stop button into a fixed-width, `tabular-nums` label so the timer no longer shoves "Take a photo" each second (S — ~10 min; `Recorder.tsx:154-163`, `styles.css`).
2. **Hold the question swap still**: keep the `ItemView` remount instant and explicitly reject adding entrance/stagger to the 25-question flow; the progress bar is the only moving part (S — decision only, ~5 min).
3. **Bar handoff**: if the bar step stays, make it a `transform: scaleX()` transition that begins on the same commit as the question (it already does) — no sequence, no extra parts (S — ~15 min, shared with animation-performance).
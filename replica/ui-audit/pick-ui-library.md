# pick-ui-library — lektor EDU

**Verdict: nothing from the curated list is installed, and almost nothing on it is warranted — the one clear gap is a toast library (Sonner) for async feedback; install nothing else.** Stack checked: root package.json:15–33 = React 19, react-dom, react-router-dom, Vite, TypeScript, @types, plus Express/pg/zod on the API. No Tailwind (so cva is out), no dark mode (so next-themes is out), no component library, no CSS-in-JS.

## Task → pick (curated list)
| Task found in this repo | Where | Pick | Decision |
| --- | --- | --- | --- |
| Toasts / notifications | no toast layer; inline `notice`/`error` strings (Admin.tsx:167–168, Result.tsx:157, Settings.tsx:76) | **Sonner** | Add when wiring admin/copy/save feedback; one `<Toaster/>` at root. Details in ask-sonner.md. |
| Unstyled accessible primitives (tabs, single-choice) | `role="tab"` without tabpanels, both tabs tabbable (Auth.tsx:49–52, Admin.tsx:169–173); options as `aria-pressed` buttons (Item.tsx:75–87) | **base-ui** | Not needed yet: two tab strips and one choice list can be fixed with native semantics in under an hour. Pick base-ui the day a real dialog/popover/combobox/select is added. |
| Drawers / bottom sheets | none exist | Base UI Drawer | No. |
| Command menu (⌘K) | none; Help search is a plain filter (Help.tsx:36–42) | cmdk | No. Admin needs a plain item-search input first. |
| OTP / verification code | none (email links) | input-otp | No. |
| General animation | one CSS keyframe (recording dot, styles.css:102–103) + two 120–200ms transitions | motion | Not needed. CSS is the right tool for hover/fade; just add `prefers-reduced-motion`. |
| Number animation | static score + inline SVG gauge (Result.tsx:19–40) | NumberFlow | No — a counting-up exam score is the wrong behavior; keep it static. |
| Charts | one inline SVG gauge; no data charts | recharts / Liveline | No. Don't add a chart library for one arc. |
| Virtualization | Admin item bank renders every row (Admin.tsx:221–243); 43 items in S28-admin.png, 228 planned (decisions.md:24) | Virtuoso | Not yet. Add status filter + search first; revisit above ~500 rows. |
| Drag and drop | none | dnd kit | No. |
| State management | user + language in two contexts (App.tsx:25–30, 150–175); everything else is screen-local server state | zustand | No. One tweak: memoize the provider value (`t` is rebuilt every App render, App.tsx:151). |
| Conditional `className` strings | `'pill ' + cond` (Home.tsx:104, Admin.tsx:233), `'subscore' + ...` (Result.tsx:45), active link (App.tsx:89) | clsx | Optional; no ternary is three levels deep. Not worth a dependency unless a component grows real variants. |
| Variant styling for Tailwind | no Tailwind | cva | Not applicable. |
| Theme switching / dark mode | none | next-themes | Not applicable. |

## Checked against the guide's "common mismatches"
- **Toasts built by hand or with a modal library** — no toasts at all; inline notices are the gap. → Sonner when needed.
- **`<div>` dropdown/dialog with manual focus handling** — no dropdown or modal exists. FAQ uses native `<details>` (Landing.tsx:76, Help.tsx:86); delete-account confirmation is an inline form with password (Settings.tsx:127–142) — appropriate, not a fake dialog. The only hand-rolled primitives are the tab strips (see table).
- **Animating a number by re-rendering text** — none.
- **Rendering a 1,000+ row list directly** — not yet (43 rows), but the admin list has no filter/search and D10 plans 228 items. Fix list UX before reaching for virtualization.
- **A `useState`-per-component web of props for shared state** — no; the two contexts are the right size.
- **Template-literal className ternaries three conditions deep** — none.

## If a real overlay appears later
base-ui is the pick for dialogs/popovers/menus/selects; it is unstyled, so the existing `.btn`/`.card`/`.field` CSS and tokens stay. Until then, adding it would be dependency churn.

## Top 3 fixes
1. Add Sonner only; mount one Toaster at the root and convert async admin/copy/save feedback — **S**.
2. Replace the two fake tablists with native semantics (segmented buttons with `aria-pressed`, or radio group for options) plus keyboard support; no new dependency — **S**.
3. Admin item bank: status filter + prompt search; defer Virtuoso until the bank exceeds ~500 rows — **M**.

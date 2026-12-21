# DESIGN.md: lektor EDU

The single place code reads its visual rules from. Owner decisions live in `replica/decisions.md`
(D41 palette, D42 fonts, D43 mark, voice). Audit findings that shaped this file: `replica/ui-audit/SUMMARY.md`.

## Brand

- Name: **lektor** with the tag **EDU**. Not a pun on any existing product.
- Mark: 32x32 rounded square, radius 8, fill `--accent`; a white vertical bar 4x16 (radius 2) at x=10, y=8;
  a warm dot r=3 at (21, 10). One drawing everywhere: `BrandMark` in `web/src/App.tsx`, `web/public/img/favicon.svg`,
  and the PNG icons in `web/public/icons/`.
- **No green anywhere.** Success states use blue (`--success`).
- Disclaimer wherever the product is described: *Not affiliated with, endorsed by, or connected to Duolingo.*

## Colour roles (tokens in `web/src/styles.css` :root)

| token | value | used for |
| --- | --- | --- |
| `--bg` | #f6f7fb | page background |
| `--surface` | #ffffff | cards, inputs |
| `--surface-2` | #eef1f8 | muted fills, tracks, skeletons |
| `--border` | #dce1ec | card borders |
| `--border-input` | #7d8799 | field and option borders (3.62:1 on white) |
| `--text` | #101828 | primary text |
| `--muted` | #5a6478 | secondary text |
| `--accent` | #1f4bb8 | primary actions, links, active tabs, gauge |
| `--accent-strong` | #173c96 | hover/pressed accent |
| `--on-accent` | #ffffff | text on accent |
| `--warm` | #d97706 | focus ring, integrated subscore bars, accents |
| `--warm-soft` | #fdf3e4 | notice background |
| `--danger` | #b42318 | errors, destructive actions |
| `--success` | #1d4ed8 | "live"/"scored" pills and success text (blue by D41) |

## Typography

- UI: **Inter Variable** (self-hosted via `@fontsource-variable/inter`, imported in `web/src/main.tsx`).
- Display (score, certificate name): **Source Serif 4 Variable** via `@fontsource-variable/source-serif-4`.
- Fallback stacks end in system-ui / Georgia.
- Scale: 12.5 / 14 / 16 / 19 / 22 / 26-32 (h1) / 64-92 (display). UI: 650 weight for headings, 400-600 body.
- Numbers that change (timers, scores, counts) use `font-variant-numeric: tabular-nums`.

## Spacing, radius, layout

- Base unit 4 px; component padding multiples of 4 (card 20-28, field gap 6, row gap 12).
- Radius: 8 (small), 12 (`--radius`), 20 (`--radius-lg`).
- Shadow: one soft token (`--shadow`).
- Public shell: max-width 920; landing 1040; app layout 1080 with a 214 px sidebar; text column 640-760.
- Breakpoint: 640 (mobile) and 860 (sidebar collapses to a scroll strip).

## Motion tokens

| token | value |
| --- | --- |
| `--ease-out` | cubic-bezier(0.2, 0, 0, 1) |
| `--dur-hover` | 160ms |
| `--dur-question` | 150ms |
| `--dur-result` | 250ms |

Rules:
- Animate `transform` and `opacity` only; the progress bar uses `transform: scaleX()`.
- Result reveal: 250ms, 40ms stagger, once. Question swap: 150ms, no stagger. Press: scale(0.98) 160ms.
- Recording dot: pulse loop 1.4s; scoring bar: indeterminate 1.2s loop.
- `prefers-reduced-motion: reduce` kills every animation/transition, pulse, indeterminate bar and press scale.

## Interaction and accessibility

- Focus: 3px `--warm` outline on buttons, options and inputs; global 2px `--accent` `:focus-visible` fallback.
- Hover styles apply only on hover-capable devices (`@media (hover: none)` resets them).
- Touch targets: minimum 44px height (buttons, tabs, sidebar links, FAQ summaries).
- Options are `role=radiogroup` / `role=radio` with arrow keys; tabs are `role=tab` + `tabpanel` with arrows.
- Every async screen has loading, empty, error and permission-denied states; Home picks a `toast` for
  transient feedback and a reserved line for inline status so the layout does not jump.
- Skeletons match the loaded layout (`.skeleton`, `shimmer`, off under reduced motion).

## Components (source in `web/src/screens/`, styles in `web/src/styles.css`)

- Button (`.btn`, `.secondary`, `.ghost`), input, textarea, select, `.option` radio, `.tabs`, `.pill`,
  `.notice`, `.card`, `.attempt-row`, `.progress`, `.gauge`, `.subscore .bar`, `.certificate`, `.toast`, `.skeleton`.
- Illustrations: `web/public/img/scene-1..3.svg` are placeholders, labelled as illustrations in alt text.

## Voice

Plain, honest, no exclamation marks. Say what is measured and what is not: results are self-administered
practice estimates, never proctored certificates. EN and RU strings live in `web/src/i18n.ts` and
`web/src/landing-copy.ts`; every new string gets both languages.

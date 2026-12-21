# astryx — lektor EDU

**Verdict: not adopted, by this skill's own rule — keep the plain-CSS stack.** The skill says an existing app that does not use Astryx keeps its current UI stack unless the user asks for Astryx (astryx SKILL.md:14). This repo has no `@astryxdesign/*` package (package.json:15–33), no `astryx` script, no `astryx-project` skill and no AGENTS.md/CLAUDE.md (neither file exists). Adding `@astryxdesign/core` + `@astryxdesign/cli`, running `astryx init` and rewriting 14 screens was therefore not done and should not be part of this audit.

The skill still gives a usable yardstick for a non-Astryx app: tokens and shared primitives instead of one-off values, and every file re-read for raw markup/literals before delivery. Measured against that:

## What already matches
- 19 custom properties (colour, radii, shadow, fonts) in one place (web/src/styles.css:1–21): bg, surface, surface-2, border, text, muted, accent, accent-strong, warm, danger, success, radii, shadow, two font stacks. Real reuse, not a utility soup.
- One primitive vocabulary reused on every screen: `.card` (styles.css:48), `.btn` + `.secondary`/`.ghost` (54–67), `.field` (69–76), `.pill` (81), `.tabs` (119–121), `.list`/`.attempt-row` (114–115), `.notice` (113). New screens already start from these, which is this skill's "start from a template" idea without the library.
- All inputs are controlled with `value`/`onChange` and labelled except the device checkbox (Setup.tsx:96–101); the skill's input rule is effectively met.

## Where the system is not enforceable yet

| Skill principle | Real drift | Fix |
| --- | --- | --- |
| Replace hardcoded `#hex` with a token | Colour literals outside `:root`: styles.css:82 (`#e7f6f0`), :92 (`#f4f7ff`), :93 and :189 (`#eaf0ff`), :101 (`#000`), :152/:171/:178–180 (`#fff`), plus TSX: Settings.tsx:124 (`borderColor: '#f2c3bd'`) | Add `--success-soft:#e7f6f0; --accent-hover:#f4f7ff; --accent-soft:#eaf0ff; --media:#0b0f19; --danger-border:#f2c3bd;` and use `var(--on-accent)` for the white text/CTA; replace the Settings inline style with a `.card.danger-zone` class. |
| No raw magic spacing | ~60 inline `style={{ marginTop: 8/10/12/14/16/20/22/24 }}` across the screens (e.g. Home.tsx:42,53,66,70; Result.tsx:121,125,139; Settings.tsx:72,78,119) with no spacing tokens in styles.css | Add `--space-1..6` (4/8/12/16/24/32) and two layout utilities (`.stack-3`, `.stack-5`) or a tiny `<Stack gap>`; replace the inline margins. |
| Re-read and replace raw markup before delivery | Nested `<main>` landmarks: App.tsx:120 wraps screens that each render `<main>` (Home.tsx:37, Setup.tsx:62, Attempt.tsx:64, Result.tsx:117, Certificate.tsx:75, Settings.tsx:69, Admin.tsx:148); live DOM has 2 `<main>`, 1 nested | One `<main>` in AppShell; screen roots become `<section>`/`<div>`. |
| Components take semantic props, not ad-hoc strings | `.btn` variants are string-suffix classes scattered as `className="btn secondary"` (dozens), `.tabs` is duplicated in Auth.tsx:49–52 and Admin.tsx:169–173, and both tab strips lack tabpanels | Extract `<Button variant>`, `<Field>`, `<Tabs>` only if the duplication grows; fix the markup now (single-choice options should be a radio group, not `aria-pressed` buttons — Item.tsx:75–87). |
| Read the component/token docs before use; one source of truth | Typography tokens promise 'Inter' and 'Source Serif 4' (styles.css:19–20, decisions.md:77 D42) but no font is loaded anywhere (package.json:15–33, index.html:1–15, no `@font-face`); live `document.fonts` is empty | Either ship the fonts (fontsource or self-hosted woff2) or remove the false tokens and declare the system stack deliberately. |

## If the owner ever asks for Astryx
It is a web design system and would fit React 19 + Vite technically, but adopting it means replacing styles.css and `.btn/.card/.field` — a migration, not an increment. Only then run the documented workflow: `astryx build "<page>"` → `astryx template <name> <path>` → `astryx component <Name>`, `astryx init`, and deliver the build. Not requested here.

## Top 3 fixes
1. Tokenize the leftover colour literals and add `--accent-soft`, `--success-soft`, `--danger-border`; delete the Settings.tsx:124 inline hex — **S**.
2. Add spacing tokens + stack utilities and replace inline marginTop styles — **M**.
3. Markup pass: one `<main>`, radio-group semantics for options, real tab semantics or plain buttons — **S**.

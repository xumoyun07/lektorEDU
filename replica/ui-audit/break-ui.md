# Break-UI audit — lektor EDU

Read-only stress audit of the app shell, Home, Admin, Result, Setup/Attempt, Settings, Certificate and Help. Fixtures were injected at the API boundary with transient Playwright `page.route('**/api/**')`; no source or test file was changed. Limits used: user name 120 / email 200 and no matching `maxLength` in Auth/Settings (`server/src/index.ts:62-64`, `Auth.tsx:58`, `Settings.tsx:81`); ticket subject 160 / body 5000 (`index.ts:697-698`, matched in `Help.tsx:109-113`); admin item payload is `z.record(unknown)` with no per-field limit (`index.ts:755`) behind a 2MB request body limit (`:22`); lists cap at 50 attempts (`:305`), 300 items (`:735`), 100 admin attempts (`:815`) and 200 tickets (`:719`). Counts (`:738`) are totals, not the cap. Dates use hardcoded `en-GB` formatters (`Home.tsx:6`, `Admin.tsx:4`, `Share.tsx:5`, `Certificate.tsx:5`). `Item.tsx` and `index.ts` changed during this audit (new question kinds were added); citations below point at the current files and the cited h2/img/limit patterns are still present.

## Part 1 — What broke

| # | Severity | Field | Worst-case value | What happens | Fix |
| --- | --- | --- | --- | --- | --- |
| 1 | Broken | Certificate layout | normal name `Aziza Karimova`, 390/320px | At 390px the right-column scores 130/155/150/123 are clipped. At 320px document `scrollWidth` is 372; `.cert-head`, `.cert-name`, `.cert-grid` all overflow (`Certificate.tsx:29-44`). | Add the 640px rule below (`styles.css:133-148`). |
| 2 | Broken | Account email | `bartholomew.fitzgerald@northwind-industries-holdings.example.com` | At 390px the topbar is 155px tall (175px with this email); at 320px document `scrollWidth` is 351 and the email clips. (`App.tsx:55-75`, `styles.css:43`). | Responsive `.account-bar`: truncate/hide email under 640px, `min-width:0`, allow only the topbar to wrap. |
| 3 | Broken | Admin item prompt | 103-char URL in a prompt | The `.list` grid track expands: row width 11,747px, page 12,218px at 1440px; the Publish/Retire button sits at x≈12,033, unreachable (`Admin.tsx:224-239`, `styles.css:114-115`). | `.list { grid-template-columns: minmax(0,1fr) }`, `.attempt-row { min-width:0 }`, and `title={item.prompt}`. |
| 4 | Broken | Result prompt | same URL in `payload.prompt` | At 320px the “Every answer” row pushes document `scrollWidth` to 441px; the 9/10 score leaves the viewport (`Result.tsx:168-187`). | Same `min-width:0` fix on `.attempt-row` and its first child, plus `overflow-wrap:anywhere`. |
| 5 | Broken | Question prompt | URL in a single-choice prompt | At 320px the `.card` has `scrollWidth` 558 (h2 537, document 578); the question text is clipped before the options (`Item.tsx:106`, `styles.css:48,87-94`). | `.card h2, .option { overflow-wrap:anywhere }`; `.options { grid-template-columns:minmax(0,1fr) }`; add a prompt class rather than targeting every h2 globally. |
| 6 | Broken | Admin bank count | 1,284 published, list capped at 300 | Header says “300 items in the bank, 1284 published” — the first number is `items.length`, the second is the SQL total, and neither is localized (`Admin.tsx:145,152`, `index.ts:735,738`). | Sum `counts` for the total; `new Intl.NumberFormat().format(...)`; paginate the list. |
| 7 | Ugly | Status/date copy | `scoring`, `failed`, RU locale | `failed` renders raw and the scoring line is hardcoded English (`Home.tsx:98-105`); dates remain `12 Dec 2026` in Russian because the formatter is fixed `en-GB`. | Map every status through `t()`, add RU entries, format with `Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-GB', …)`. |
| 8 | Ugly | Singular counts | one item / one answered question | Result says “1 questions answered” (`Result.tsx:122`); Admin says “1 items in the bank” (`Admin.tsx:152`). | `Intl.PluralRules` or separate `_one` keys for both strings. |
| 9 | Ugly | Full name | `"  Sam   Lee "` (pasted; server does not trim updates) | Greeting becomes “Hello, .” because `full_name.split(' ')[0]` returns an empty first token (`Home.tsx:41`; `Settings.tsx:23` saves untrimmed). | `const first = user?.full_name.trim().split(/\s+/)[0]`; trim on save too. |
| 10 | Ugly | Support ticket body | 5,000 chars (`index.ts:698`) | One row is 3,207px tall; 200 tickets make the page enormous with no collapse (`Admin.tsx:259-268`). | Clamp preview to ~4 lines with a Show more/`<details>` expansion. |
| 11 | Ugly | Run status pill | `in progress` at 320px | `.pill` wraps onto two lines and the score drops below it inside the row’s inner `.row` (`styles.css:78-81,115`; `Home.tsx:103-110`). | `.pill { white-space:nowrap; flex-shrink:0 }`; stack the metadata under the date on ≤420px rather than letting the pill wrap. |
| 12 | Fragile | Name/email validation | 121-char name, 201-char email | Inputs have no `maxLength`; the server rejects with generic “Something went wrong” (`Auth.tsx:58`, `Auth.tsx:63`, `Settings.tsx:81`, `index.ts:62-64`). | `maxLength={120}` on name fields, `maxLength={200}` on email fields, trim, and show a field-level error. |
| 13 | Fragile | Truncated text | prompt >90 chars / response >80 chars; emoji near the cut | Result uses `slice(0,90)`/`slice(0,80)` — code units, so an emoji can split — and Admin ellipsis has no title or detail view (`Result.tsx:171,183`, `Admin.tsx:225-227`). | Use CSS `line-clamp` where possible; if slicing, use `Intl.Segmenter` grapheme boundaries; always expose the full value via `title`/detail view. |
| 14 | Fragile | Empty admin lists | 0 items or 0 attempts | The cards render blank; unlike Support, there is no empty-state copy (`Admin.tsx:220-243,275-294`). | Add “No items yet…” / “No runs yet…” paragraphs. |
| 15 | Fragile | Question image | broken/slow `imageUrl` | `<img>` has no `onError` fallback and no intrinsic dimensions (`Item.tsx:305,366`, `styles.css:99`). | Give `width`/`height` or `aspect-ratio`, and an `onError` placeholder so a 404 does not show a broken-image icon. |

Fix blocks for the layout failures:
```css
/* #1 */
@media (max-width: 640px) {
  .certificate { padding: 24px 20px; border-radius: var(--radius); }
  .cert-name { font-size: 30px; margin-top: 20px; }
  .cert-overall { font-size: 68px; }
  .cert-grid { grid-template-columns: 1fr; gap: 8px; }
}
/* #2 */
.topbar { flex-wrap: wrap; row-gap: 8px; }
/* add class account-bar to the App.tsx:61 row */
.account-bar { display:flex; flex-wrap:nowrap; min-width:0; margin-left:auto; gap:8px; }
.account-email { min-width:0; max-width:200px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
@media (max-width: 640px) { .account-email { display:none; } }
/* #3–#5 */
.list { grid-template-columns: minmax(0, 1fr); }
.attempt-row { min-width: 0; }
.attempt-row > div:first-child { min-width: 0; }
.card h2, .option { overflow-wrap: anywhere; }
.options { grid-template-columns: minmax(0, 1fr); }
```

## Part 2 — Decisions for you
- **Admin prompt display:** keep one-line ellipsis + `title`, or clamp to two lines? Recommendation: one line with `title` now, and add a read-only item detail view — the list is currently the only place to see a prompt and currently hides it with no way to read it.
- **Support tickets:** clamp the body to four lines with Show more. Raw 5,000-char rows are unusable.
- **Item bank scale:** paginate server-side before raising the 300-row cap; virtualization is overkill for 300, and the count must come from SQL rather than the loaded page.
- **Phone header:** hide the email below 640px (it is already shown in Settings) rather than truncating it to a few characters.
- **Certificate on phones:** single-column score grid; no horizontal scroll for a printable document.
- **Failed/scoring copy:** choose human wording (“Could not score”, “Still scoring”) and add retry; this is product copy, not just translation.

## Part 3 — What held up
- Home has an explicit empty state and error line; Help has a no-results message; Support has “Nothing yet.”; long ticket emails wrap in the sent confirmation.
- The API caps make the 1,000-row fixture impossible: 50 attempts, 300 items, 100 admin attempts, 200 tickets. A 300-item / 100-attempt / 200-ticket fixture loaded in ~0.84s and scrolls; virtualization is not required at these caps.
- Ticket subject/body frontend limits match the server (160 / 5000) and render as normal form constraints.
- React escapes every rendered value; there is no `dangerouslySetInnerHTML` in `web/src`.
- `.app-main` and `.subscore` already have `min-width:0`; the score grid itself wraps cleanly at 320px. Long values inside inputs scroll internally and do not widen the page.
- Score and date arithmetic stayed finite and readable for every fixture; no `NaN`/`undefined` appeared.

**Toggle.** None persisted: the audit is read-only. The equivalent fixture swap was applied transiently at the API boundary. Worst-case fixtures (50 runs / 300 items / 100 attempts / 200 tickets / 1,284 published) were rendered at 1440, 390 and 320px; empty-state and one-answered-question behavior was spot-checked at 320px (empty Admin attempts/items and Home confirmed, including the missing empty copy). A permanent dev-only toggle would belong at a `?data=worst` read beside the data fetch in `Home.tsx:25`, `Admin.tsx:86` and `Result.tsx:70`; it was not created here. Say `fix all` or `fix 1, 3` and I’ll apply them.

## Top 3 fixes
1. **Make the certificate responsive** — mobile padding, one-column grid, smaller display type. Effort: **S**.
2. **Fit the account bar on phones** — truncate/hide the email and keep the bar one line; also fix the topbar at 320px. Effort: **M**.
3. **Add `min-width:0` / `minmax(0,1fr)` guards plus prompt wrapping** so one long URL cannot push Admin, Result or the question card off-screen. Effort: **S**.

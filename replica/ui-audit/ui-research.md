# UI research - Where should the English/Russian switch live, and what should it do?

**Question picked.** The audit found that lektor EDU has Russian copy but a Russian-speaking visitor cannot reach it before signing in, and the choice is held only in one browser. This research settles where the control belongs, what it says, where the choice lives, and what the page must do when it changes. Researched 2026-12-21. No project code changed.

**State check (16:49):** files were being edited by other agents during the research; the language control is still only in the signed-in AccountBar, Landing/Auth still have no switch, and nothing writes `document.documentElement.lang`. The recommendation is unchanged.

## 1. Recommendation
Put one language control in the header of every public and signed-in page, labelled with the language it switches to in that language ("Русский" while the page is English, "English" while it is Russian) - not "RU"/"EN" - and give the label a `lang` attribute. Keep the existing `.btn.ghost` look (36px tall, 16px muted text): place it in `.landing-nav` before Help and in `.topbar` for the app. Drive the choice through the URL first (`?lang=ru`), then `localStorage`, then the visitor's `navigator.language`, and persist it to the signed-in profile with the existing `PATCH /me`. Every switch must set `document.documentElement.lang`, and the control should appear only on pages whose copy is actually translated: today Landing and Auth qualify; Help, Password, Verify, Share and Certificate do not.

## 2. What I found

| Finding | Who does it | How I know | For us |
| --- | --- | --- | --- |
| The switch sits in the global header on every page, names the target language in that language, carries `lang`/`hreflang`, and each language has its own URL whose `<html lang>` matches. | [Canada.ca](https://www.canada.ca/en.html), [GOV.UK (Land Registry)](https://www.gov.uk/government/organisations/land-registry) | Measured: Canada.ca at 1440px, `a[lang=fr]` "Français" at x=1228, y=10, 62x22px, 16px, href `/fr.html`; after the click the URL is `/fr.html` and `<html lang="fr">`. GOV.UK: `a[lang=cy]` "Cymraeg", 16px underlined, href `/government/organisations/land-registry.cy`. | Do it. Our only switch is `LanguageButton` with text "RU"/"EN" (`web/src/App.tsx:41-53`), rendered only inside `AccountBar` (`App.tsx:60-76,113-115`). Landing has no switch (`web/src/screens/Landing.tsx:13-19`) and neither does Auth (`web/src/screens/Auth.tsx:40-84`). See `replica/clone-screens/S03-login.png`. |
| Free-test competitors bury or omit it. | [EF SET](https://www.efset.org/), [Duolingo English Test](https://englishtest.duolingo.com/applicants) | Measured: EF SET's endonym links (English, Français, Deutsch, Русский, Español; 12px) sit at y~5,570px in the footer, targeting `/ru/` etc. DET's landing has no language links. | Beat them: header on every page. Bilingual copy is already a landing claim (`web/src/landing-copy.ts:54`), so it is a differentiator, not a nice-to-have. |
| Detection and caching order: querystring -> hash -> cookie -> localStorage -> sessionStorage -> navigator -> htmlTag -> path -> subdomain; cache to localStorage/cookie; `htmlTag` defaults to `document.documentElement`. | [i18next-browser-languagedetector](https://github.com/i18next/i18next-browser-languagedetector) (open source) | Read in source (README default options). | Use `?lang` -> localStorage -> `navigator.language`, cache to localStorage. Ours always starts at 'en' unless a stored value exists (`App.tsx:131-135`), so a Russian browser lands in English. |
| The `lang` attribute on `<html>` must match the language of the page (SC 3.1.1, Level A; technique H57). | [W3C WCAG 2.2, Understanding 3.1.1](https://www.w3.org/WAI/WCAG22/Understanding/language-of-page.html) | Documented. | Fix: `<html lang="en">` is static (`web/index.html:2`) and `setLang` (`App.tsx:137-141`) never updates it; measured `document.documentElement.lang === "en"` on the RU landing and in the RU app. Russian is read with an English voice, and search engines get the wrong language. |
| Language links use the target language's own name, not a code or flag. | Canada.ca, GOV.UK, [Wikipedia](https://en.wikipedia.org/wiki/English_language), EF SET | Measured: "Français" / "Cymraeg" / "Русский" / endonyms everywhere; Wikipedia's `a[lang=ru]` "Русский" (hreflang=ru) sits behind a "317 languages" button. | Use "Русский"/"English" with `lang`; the current "RU" and the English-only aria-label "Interface language" (`App.tsx:47`) are ambiguous for the audience. |

## 3. Skip
- A multi-language menu with flags: the product promises only EN/RU; a two-way switch is faster, and flags name countries, not languages.
- Path-prefix routing (`/ru/...`) and server-side language negotiation: this is a client-rendered Vite SPA with no SSR; `?lang=ru` plus localStorage gives shareable URLs without rebuilding routes.
- A browser-translation widget or third-party overlay: it would not translate our own fixed RU copy and would break the promise of the interface following the user.
- Translating admin screens: they are owner-only by design (`web/src/i18n.ts:5-9`).

## 4. Couldn't check
- DET: a button reading "English" at y~3,251px could not be opened in automation (click timed out), and I did not create accounts, submit forms or start tests on reference sites; so DET's selector behaviour is unknown.
- GOV.UK: the home page, Universal Credit and Tax codes pages showed no toggle; only pages with a Welsh translation carry it (the Land Registry page did). Assumed per-page, not global.
- Wikipedia: the language list is hidden behind the "317 languages" button; I verified the anchor, target and `hreflang` in the DOM, not the opened list.
- EF SET signed-in behaviour was not checked; only the public footer.

**Next step:** decided enough to build - implement with `replica-build` (or fold into the unslop sweep); no prototype needed.

## Top 3 fixes
1. Add the switch to Landing and Auth, labelled "Русский"/"English" with `lang`, and make `setLang` set `document.documentElement.lang` and the `?lang=` query - **S** (1-2 h).
2. Make the language choice follow the visitor: `?lang` -> localStorage -> `navigator.language` (replacing the always-'en' default), persisted through the existing `PATCH /me` - **S** (45 min).
3. Translate the remaining candidate-facing screens (Help, Password, Verify, Share, Certificate, sidebar footer, Item/Recorder/error strings) and format dates by locale (`en-GB` today at `screens/Home.tsx:6`); then show the switch there - **L** (1-2 days).

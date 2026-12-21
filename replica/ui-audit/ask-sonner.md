# ask-sonner — lektor EDU

**Verdict: off-stack — Sonner is not installed and there is no toast layer to configure, style or debug.** `sonner` is absent from package.json (dependencies :15–19, devDependencies :20–33); `web/src` has no `sonner` import and no hand-rolled toast/portal. Per the brief this is the short report: what the app does instead, where this guide's calls map, and the exact minimal wiring if toasts are added.

## What the app does instead (and why it sometimes fails)
- **One inline notice at the top of the Admin page** (Admin.tsx:167–168) while the actions are in lower tabs/cards: "Run retention now" (Admin.tsx:251–255), "Rescore" (Admin.tsx:288), "Create draft" (Admin.tsx:215). After clicking, the confirmation appears off-screen; `load()` also swallows failures from attempts/support/health (Admin.tsx:88–90), and retention/rescore have no error path of their own.
- **Result share**: the "Copy link" button calls `api.share(id)` again (Result.tsx:93–99, 149) — a network POST just to copy — reports success as 12px green text below the row (Result.tsx:157), and has no catch if the POST fails.
- **Settings**: `saved` is set (Settings.tsx:25, 76) and never cleared when the user edits again; profile save has no busy state; "Download JSON" (Settings.tsx:43–52) has no success or error feedback at all; password change/delete navigate away silently.
- **Inline form errors** with `role="alert"` beside the field (Auth.tsx:70, Setup.tsx:103, Settings.tsx:75, Help.tsx:115, Recorder.tsx:170) are already the right pattern — Sonner should not replace those.

## Mapping the guide's calls to this app
| Guide call | Where it belongs |
| --- | --- |
| `toast.promise(promise, { loading, success, error })` | `adminRescore`, `adminRetention`, `exportData`, `share` |
| `toast.loading` + update by `id` | long retention/rescore if not using promise |
| `toast.success` / `toast.error` | copy link, profile saved, failures currently swallowed |
| one `<Toaster />` at the root | `main.tsx`, next to `<App/>`; never per screen |
| headless `toast.custom` (styling ladder, step 4) | recommended styling path here: no Tailwind, Sonner's injected CSS does not know the styles.css tokens, so classes would need `!important` everywhere |
| `theme` | defaults to `'light'`; this app has no dark mode, so pass nothing or `theme="system"` |
| call from handlers, not effects | needed because React StrictMode is on (main.tsx:8) |

## Exact minimal wiring (if adopting)
```tsx
// npm i sonner
// web/src/main.tsx
import { Toaster } from 'sonner';
// ...<BrowserRouter><App /><Toaster position="bottom-right" richColors closeButton /></BrowserRouter>

// web/src/screens/Admin.tsx — replace the setNotice/setError dance for async actions
import { toast } from 'sonner';
const runRetention = () => toast.promise(api.adminRetention(), {
  loading: 'Running retention…',
  success: r => `Retention: ${r.report.mediaDeleted} media, ${r.report.sessionsDeleted} sessions, ${r.report.attemptsAbandoned} runs.`,
  error: 'Retention failed.',
});
```
Notes from the guide that apply: mount exactly one Toaster (a second without its own `id` duplicates every toast; no modal/stacking context exists here, so z-index is a non-issue today); keep persistent `notice` only if it should survive navigation; `duration: Infinity` is not needed anywhere here.

## Top 3 fixes (useful even without Sonner)
1. Admin feedback: `toast.promise` for rescore/retention/create, or at minimum move notice/error next to the action and disable buttons while busy — **S**.
2. Result "Copy link": copy the existing URL only, never re-POST; surface success/failure (toast or inline) — **S**.
3. Settings: transient, cleared success/error feedback for profile save and JSON export — **S**.

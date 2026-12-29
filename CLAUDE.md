# CLAUDE.md — Abhinav Nigam portfolio

Read this first, then `docs/08-HANDOFF.md` (the full knowledge transfer), `docs/09-FRESH-ACCOUNTS.md` (setup on new
accounts: repo, Netlify, domain) and `docs/00-README.md` (spec index and decisions log). The docs in `docs/` are
the source of truth; code is a compiled version of them.

## What this is
Personal website of **Abhinav Nigam, Senior Software Engineer at Google**. Minimal, light, fast, with two
showpieces: **Ask Abhinav** (a chatbot grounded only in `shared/knowledge.md`) and the **bucket list / travel
journal** (`/bucket-list`: an interactive map in two eras, 1826 and 2026, with a page per country and city).
Live: https://abhinav-n.netlify.app (target domain `abhinavnigam.in`, not attached yet).

## How to work on it
- **Think before coding.** State assumptions; ask when the request is ambiguous; push back if something simpler exists.
- **Spec first for anything non-trivial.** Edit the relevant doc in `docs/` (PRD → App Flow → schema/brief), then code.
  Log decisions in the table in `docs/00-README.md`. A mismatch between code and doc is a defect.
- **Surgical changes.** Touch only what the task needs; match the surrounding style and comment density.
- **Verify, then report.** Build, run the tests, look at the result (screenshots at phone and desktop size, both eras
  on travel pages). Report failures plainly.
- **Commit only when asked.** Never force-push `main`. The owner pushes.
- **No attribution lines in commits.** Do not add `Co-Authored-By` (or any tool credit) to commit messages or PRs:
  the client wants only his own name in the history.
- **Never paste or commit secrets.** Keys live in `.env` (git-ignored) and in Netlify's environment settings.

## Commands
| | |
|---|---|
| `pnpm install` | install (pnpm 11, Node 22) |
| `pnpm dev` | dev server on :3000 (Express + Vite) |
| `pnpm build` | knowledge → vite build → prerender every route → SEO/budget gate → server bundle |
| `pnpm check` | TypeScript |
| `pnpm test` | unit tests (vitest) |
| `pnpm test:e2e` | browser tests (Playwright) against the **built** site on :3100; run `pnpm build` first |
| `pnpm test:lighthouse` | mobile and desktop Lighthouse reports for every built route against localhost :3100; run `pnpm build` first |
| `pnpm knowledge` | regenerate `shared/knowledge.generated.ts` from `shared/knowledge.md` |
| `NODE_ENV=production PORT=3100 node dist/index.js` | serve the built site locally (like production) |

## Non-negotiables (client decisions)
- **Light theme only** on the main site. No dark mode, no theme switcher. Fonts Poppins (display) + Inter (text),
  self-hosted. Design system: `docs/04-UI-UX-BRIEF.md` (Reino Studio–derived, monochrome, big statements).
- **Travel section** is the one place allowed to be spectacular: one map is the whole page (never add a second map),
  two eras painted by one engine, no political borders ever (coastlines only), no stock or borrowed photos
  (placeholders until the client supplies his own), the couple's voice ("we"). Do not invent the wife's name or trips.
- **Chatbot facts** come only from `shared/knowledge.md`. Personal life: only "Abhinav is married"; nothing more.
- **No visible flash on load.** Pre-built pages must already be in their final state on the first frame
  (era, chapter, controls). See "Load without a flash" in `docs/08-HANDOFF.md`.
- **No credit lines or contributor traces** of the developer or of Claude in the client's repos
  (see "Repositories" in `docs/08-HANDOFF.md`).

## Gotchas
- The app loads a separate module for each route. It hydrates pre-rendered markup except on the main travel map and the legacy IDE, which mount with browser-specific state. Keep the first frame correct before JavaScript runs.
- Travel CSS is `client/public/travel/travel.css`, inlined into travel pages by `scripts/prerender.ts`. Era rules key
  off `html[data-era]`, set before paint by `client/public/travel/era.js`.
- Tailwind is present: avoid class names that clash with its utilities (e.g. `ring`).
- `scripts/check-seo.ts` enforces title 30–60 and description 120–160 characters, and JS ≤ 420 kB / CSS ≤ 90 kB.
- Groq free tier: about one long question per minute per model; Ask falls back across three models.

# 08 — Handoff: everything needed to continue

Written 2026-11-04 when development moved to the client's own Claude Code account. It gathers what was built, why,
how it works, how to run and ship it, and what is still open. Read with `CLAUDE.md` (rules) and `00-README.md`
(decisions log). Where this file and older docs disagree, this file and the decisions log win.

## 2026-12-28 release updates

- The canonical origin in `shared/site-origin.ts` drives metadata, structured data, the sitemap, `robots.txt`, the plain-text AI profile, and the Know Me links to the main portfolio. The release used the original Netlify URL until the custom domains passed HTTPS verification.
- Home describes verified work relevant to frontend, full-stack, and forward deployed roles. The employment title remains Senior Software Engineer at Google.
- Vite splits pages into separate modules. The client hydrates the existing HTML on normal portfolio and journal pages. The map and legacy IDE keep their browser-specific startup.
- Netlify Blobs enforces five Ask questions per visitor IP per UTC day. Ask treats browser-supplied chat history as untrusted and checks profile citations against the selected sources. The third Groq fallback is `qwen/qwen3.8-27b`.
- Run `pnpm test:lighthouse` against the built preview at `http://localhost:3100` for mobile and desktop scores. Sample travel pages remain out of the search index while the client prepares final content.
- Published directly to Netlify as deploy `6b32787eba59fce095b30048`. Verified the live canonical profile, sitemap, crawler rules, health endpoint, referral readiness, and a Groq reply with a matching CV source. The hosted draft returned HTTP 429 with a retry time on the sixth request.
- Published the Know Me update as Netlify deploy `6b32a42a7a985558c1515b18` and verified the live portfolio-to-Know-Me round trip. Netlify requires a primary custom domain before it will add `linktree.abhinavnigam.in` as an alias. The client's DNS is hosted by Spaceship.
- Staged the old Netlify homepage and Know Me redirects in `netlify.toml` for `release/custom-domain`. Netlify's local matcher verified the `301` status and destinations, and the API rewrite still works. The production build and all 28 unit tests passed. The redirect release was held until both custom destinations passed HTTPS verification.
- Chrome checks covered all 60 built routes and the 404 page at phone and desktop widths. Lighthouse ran 120 route and device combinations. The six indexable pages reached 99–100 Performance and 100 Accessibility in verified runs. The unfinished travel map and legacy IDE still fall below the mobile performance target. The IDE also has contrast issues and undersized desktop controls.

## Client GitHub release

This release applies the portfolio changes from `ZAiRO26/Abhinav-Portfolio-2026` commit `b209e5f` on top of the client repositories' shared `main` commit `96a615f`. Use the same `release/custom-domain` commit in `abhinavnigam2207/abhinavnigam.in` and `abhinavnigamsocial/Abhinav-Nigam`. The commit uses `[skip netlify]` so the branch pushes do not trigger a Netlify deploy.

The client Netlify project has the production environment variables and passed health, Ask, and referral readiness checks on its Netlify URL.

## 2026-12-29 custom domain cutover

- The client Netlify project `abhinavnigamin` deploys from `abhinavnigam2207/abhinavnigam.in` on `main`. Its primary domain is `https://abhinavnigam.in/` and `https://linktree.abhinavnigam.in/` serves Know Me. Spaceship manages DNS. Both URLs passed HTTPS and page checks.
- The shared origin points to `https://abhinavnigam.in`. Know Me's name, portfolio card, and footer use the custom domain. The production build uses it for the sitemap, canonical URLs, and AI profiles.
- The old `abhinav-n` homepage and both spellings of its Know Me path return permanent redirects. The Know Me name link takes visitors directly to the main custom domain.
- Google Search Console accepted a homepage indexing request. The six-URL sitemap is at `https://abhinavnigam.in/sitemap.xml`.
- Mobile Know Me uses prerendered links and a static background. It loads the interactive shell on scroll or focus. The homepage skips offscreen rendering work and pauses animations when their sections are out of view. Netlify's public badge is disabled on the client project.
- Know Me isolates the static haze and WebGL canvas below its content. `e2e/knowme.e2e.ts` checks the background layers on desktop and phone so the gradients do not wash out the text or cards when the shared site wrapper changes.
- Ask uses the full site menu throughout the chat. Its portrait and close button sit beside Menu on desktop and on a separate row on phones. `e2e/ask.e2e.ts` checks that both controls stay clear of Menu and that Escape restores menu focus.

---

## 1. The site at a glance

| Route | Page | Notes |
|---|---|---|
| `/` | Home | Hero, selected work slider, experience (fold-outs for Observe.ai and Rapido), company logo grid that flips, skills, writing, contact |
| `/blog/` | Writing | His DEV.to / Medium articles (links out) |
| `/ideologies/` | Ideologies | His 20 principles (as engineering manager, as senior engineer) |
| `/google-refer/` | Google referral | Form → his Google Sheet + Drive (Apps Script). FAQ alongside, foldable |
| `/ask/` | Ask Abhinav | Chatbot grounded in `shared/knowledge.md` |
| `/knowme/` | Know Me | Link-in-bio page with a live aurora background (WebGL in a worker) |
| `/bucket-list/` | Bucket list | The travel map + life list (section 5) |
| `/bucket-list/<country>/` | Country journal | 18 pages, generated from data |
| `/bucket-list/<country>/<city>/` | City journal | 33 pages, generated from data |
| `/ide/` | VS Code–style portfolio | Old design kept at the client's request; lazy-loaded, noindex, linked from the footer only |
| `/experiences` | → redirects to `/bucket-list/` | |

Subdomains planned: `ask.abhinavnigam.in` serves Ask, and `linktree.abhinavnigam.in` serves Know Me at its root. The existing `knowme.abhinavnigam.in` route also serves Know Me. The Netlify rewrite and local preview use the same host rules in `shared/site-origin.ts`.

## 2. Stack and architecture

- **Client:** React 19, TypeScript, Vite 7, wouter (routing), Tailwind 4 (only some pages), hand-written CSS
  (`client/src/minimal.css` for the site, `client/public/travel/travel.css` for travel).
- **Server:** Express + tRPC, bundled with esbuild into one Netlify function (`netlify/functions/api.ts`).
  Endpoints: `GET /api/health`, `GET /api/referrals/status`, `POST /api/referrals`, tRPC `assistant.ask`.
- **Pre-rendering:** `scripts/prerender.ts` renders every route to static HTML (`dist/public/<route>/index.html`)
  with its own title, description, canonical, robots, JSON-LD; writes `sitemap.xml`, `llms.txt`, `llms-full.txt`;
  inlines the main stylesheet (and the travel stylesheet on travel pages) and preloads fonts.
- **Mounting:** the main portfolio and journal pages hydrate the pre-rendered HTML. The map and legacy IDE mount with browser-specific initial state.
- **Build gate:** `scripts/check-seo.ts` fails the build on bad titles/descriptions, a noindex page in the sitemap,
  missing files, or JS > 420 kB / CSS > 90 kB.
- **Hosting:** Netlify project `abhinav-n`, auto-deploys `main` of the ZAiRO26 repo (see section 8). Node 22.

## 3. Content: where every word lives

| What | File |
|---|---|
| CV, roles, featured work, skills, articles, profile links | `client/src/content/site.ts` |
| Ideologies | `client/src/content/ideologies.ts` |
| Referral FAQ | `client/src/content/referralFaq.ts` |
| Page titles and descriptions | `client/src/content/pageMeta.ts` |
| Travel: countries, cities, journals, India places, chest | `client/src/content/travels.ts` |
| Life list, next up, principles, moments | `client/src/content/lifeList.ts` |
| Everything the chatbot knows (+ riddles, 30 off-topic replies) | `shared/knowledge.md` → `pnpm knowledge` |
| Company logos, photo | `client/public/logos/*.webp`, `client/public/abhinav.webp` (`abhinav.jpg` kept for social cards) |

Rule from the client: public content comes only from these files and mirrors his CV and what he has sent.

## 4. Ask Abhinav (chatbot)

- **Provider:** Groq. Models: `openai/gpt-oss-120b`, falls back to `openai/gpt-oss-20b`, then
  `qwen/qwen3.8-27b` when rate limited. No retries on the same model. Guard model
  `meta-llama/llama-prompt-guard-2-86m` checks each question for jailbreaks in parallel.
- **Retrieval (RAG):** `server/_core/abhinavRag.ts`. `shared/knowledge.md` is split into sources (`##` headings).
  The question plus the visitor's previous question is matched by keywords (with synonyms such as wife → married,
  holiday → travels, study → education). The prompt gets the short **Overview** source always, plus the top matching
  sources (about 760 tokens instead of the whole file, which used to exhaust Groq's per-minute allowance).
- **Rules:** facts only from the sources, cite them as [1]; say "I don't have that detail" rather than guess; family is
  off-limits beyond "married"; out-of-scope requests return a hidden marker and the server swaps in one of 30 prepared
  witty replies. Output is checked for leaked instructions (canary string, rule wording, the word FACTS).
- **Tested:** red-team runs on the live site (two leaks found and closed) and a 25-question accuracy test
  (`node .qa/ask-eval.mjs <site> <out.json> [filter]`; uses ~25 Groq requests, ask before running on live).
  Last run: 25/25 answered and correct.
- **Rate limit on the site:** five questions per visitor IP per UTC day, stored in Netlify Blobs.
- **Known quirk:** the bot sometimes switches between "I" (as Abhinav) and "he".
- **To teach it something:** edit `shared/knowledge.md`, build, deploy.

## 5. Bucket list / travel

### The map (top of `/bucket-list`)
- One canvas engine: `client/src/components/site/ExpeditionMap.tsx` (lazy chunk). Real coastlines from Natural Earth
  (`client/public/travel/coast-110.json`, then `coast-50.json` for close-ups; built by `scripts/build-coastlines.ts`).
  No borders, no map library. Flat chart or orthographic globe. Frame = `advance` + painters (sea, land, sea names,
  routes, rim, compass, marks).
- **Two eras:** 1826 (parchment chart, red X, dashed routes, wax seals, compass rose, IM Fell typeface) and 2026
  (dotted globe, flight paths, pins, boarding passes). A **door** asks once; choice in `localStorage`
  (`expedition-era`) or `?era=`. Switch any time (circular reveal). Leaving the travel pages removes the era from
  `<html>` so the rest of the site is never shown in 1826 (`client/src/App.tsx`).
- **Interaction:** drag/turn, pinch and two-finger move, double tap, hover cards, click a country to fly in
  (`#jpn` in the address), click a city to plunge into its journal page. The globe turns on its own, pausing while
  held, pointed at or zoomed. Reset returns to the whole world in one step. Back/swipe-back steps out of dives and
  the stamp book (history entries).
- **Stamps:** visitors collect a stamp per country they open (`localStorage` `expedition-stamps`), shown in a
  turning-page stamp book (passport in 2026, book of seals in 1826). A hidden chest/plane can be found.
- **Passport scroll:** pinned section that turns a passport page per country as you scroll.

### The lower half (added 2026-10-15, commit `49fc323`, on trial)
So far (numbers) → The life list (chapter tabs: Places, Adventures, Food, Learn & make, Work & giving back,
Together, Everyday; Places = the real countries) → Next up → Moments → How we choose → Add to our list
(suggestion form, Netlify Forms). Items with a place show on the map (`#list-<id>`) and Back returns to the list.
Details: `docs/07-LIFE-LIST.md`. **If the client says "revert"**: `git revert 49fc323`, then put back "33 cities" in
`docs/00-README.md` and the JS budget 400 in `scripts/check-seo.ts`, rebuild, run tests.

### Data and status
- **Real:** 18 countries and 33 cities, in the client's order (Scotland listed on its own as he gave it).
- **Placeholders:** every journal's words and photos, the India places, every life-list item outside Places,
  next-up trips, principles. Flags: `travelsAreSample` (travels.ts) and `lifeListIsSample` (lifeList.ts) keep the
  travel pages `noindex` and show notices. Set them to `false` only when the real content is in.
- Photos: `Photo` takes `src` or `video`; without a file it draws a labelled placeholder. Never use stock or borrowed
  images, and never the antique maps the client once shared.

### Load without a flash (important)
Pre-built pages are already right on the first frame: `client/public/travel/era.js` (blocking, in `<head>`) puts the
era, the door flag, the dived flag and the life-list chapter on `<html>`; all era/chapter CSS keys off those
attributes; words that differ by era are both in the page (`EraText`); controls that depend on the visitor stay
hidden until known; the map draws nothing until its coastline arrives, then fades in. Check with
`node .qa/frames.mjs <url> <era> <outDir>` (records every painted frame of a reload).

## 6. Google referral page
Form (name, email, phone optional, current company, previous companies as chips, job link, resume ≤ 4 MB, consent)
→ `POST /api/referrals` (zod validation, honeypot, 5 per hour per visitor, file type by magic bytes) → the client's
Apps Script web app → a row in his Google Sheet and the resume in his Drive. Script and setup:
`docs/referral-sheet/Code.gs` and `README.md`. Env: `REFERRAL_SCRIPT_URL`, `REFERRAL_SCRIPT_SECRET`.
When those are missing the form shows "opens soon" and offers email.

## 7. Speed, SEO, accessibility
- Fonts self-hosted and preloaded; stylesheets inlined; WebP images at 2× size; map door pre-built; aurora in a worker
  and skipped on software-rendered WebGL.
- Lighthouse (local, Netlify-like): desktop 99–100 on every page; phone 93–98, except `/bucket-list` ≈ 73 (big page,
  4-second route intro, and `createRoot` re-rendering the whole page). Accessibility 100 everywhere.
  **Next speed step:** per-page code splitting and taking over the pre-built page instead of redrawing it; that also
  brings JS back under 400 kB.
- SEO: canonical URLs on `abhinavnigam.in`, JSON-LD (Person, ProfilePage, Blog, FAQPage, breadcrumbs), sitemap of
  indexable pages, `llms.txt`, robots allowing AI crawlers. Travel pages are `noindex` while they hold samples.

## 8. Repositories, accounts and deploy

| Repo | Use |
|---|---|
| `github.com/ZAiRO26/Abhinav-Portfolio-2026` (private) | Original working repo; Netlify `abhinav-n` deploys its `main` |
| `github.com/abhinavnigam2207/abhinavnigam.in` | The client's repo. Holds a cleaned history: every commit by Abhinav Nigam, no co-author lines, no `.claude/` |
| `github.com/abhinavnigamsocial/Abhinav-Nigam` | Second client copy (same cleaned history) |

The cleaned copies were produced by `.git/push-client.py` (lives in `.git/` of the developer's clone, not in the
repo): it clones `main`, runs git-filter-repo to set author/committer to
`Abhinav Nigam <14868877+abhinavnigam2207@users.noreply.github.com>`, strips `Co-Authored-By` lines and `.claude/`,
and pushes. The rewrite is deterministic, so repeated runs fast-forward.

**Going forward (client's account):** full step-by-step in [09 — Fresh accounts](09-FRESH-ACCOUNTS.md). work directly in `abhinavnigam2207/abhinavnigam.in`, commit under the client's
identity, no attribution lines. To make Netlify deploy from it: Netlify → Site configuration → Build & deploy →
Link repository → choose `abhinavnigam2207/abhinavnigam.in`, branch `main`, build `pnpm run build`, publish
`dist/public` (already in `netlify.toml`). Or create a new Netlify site under the client's account from that repo and
copy the environment variables. Then attach the domain.

**Environment variables** (Netlify → Site configuration → Environment variables; names only, never values in git):
`GROQ_API_KEY` (Functions scope), `REFERRAL_SCRIPT_URL`, `REFERRAL_SCRIPT_SECRET`. Locally the same names in `.env`.
Changing them needs a redeploy. **Rotate the Groq key** that was pasted in a chat on 2026-10-14 if not yet done.

**Netlify Forms** must be enabled (Forms → enable form detection) for the bucket-list suggestion form to store
submissions.

**Rollback:** Netlify → Deploys → pick an earlier deploy → Publish deploy (instant, code untouched), or `git revert`.

## 9. Quality tooling

| Tool | What it does |
|---|---|
| `pnpm test:e2e` (`e2e/travel.e2e.ts`) | ~73 browser tests, phone + desktop: door, era before script, no-flash map, stamps, dives, Back, reset, stamp book, journals, life list, form, every travel page error-free and no overflow |
| `.qa/audit-life.mjs <base> <reference> <out>` | QA audit: all routes, script errors in both eras, overflow at 5 widths, keyboard + focus, era switch, links + Back, form states, reload frames, kept-section regression |
| `.qa/pages.mjs <base> <out>` | Full-page screenshots of every page for before/after pixel comparison |
| `.qa/shots.mjs <base> <out>` | 54 deterministic travel screenshots |
| `.qa/sheet.py diff <before> <after>` / `sheet` | Pixel diff of two screenshot folders / contact sheets |
| `.qa/frames.mjs <url> <era> <out> [w h]` | Records every frame painted during a reload |
| `.qa/ask-eval.mjs <site> <out> [filter]` | 25-question chatbot accuracy test (uses Groq quota) |
| `scripts/redteam-ask.ts` | Jailbreak/red-team run against Ask (uses Groq quota) |

## 10. Open items (as of 2026-11-04)

**Client to supply**
- Travel journals: per country and city a line or two, photos/videos, facts (when, days, best meal); his India places.
- The life list: real items per chapter (title, done year, place, together, why), next-up trips, "how we choose" lines.
  Then set `travelsAreSample` and `lifeListIsSample` to false.
- Earlier open questions: Know Me "flip image"; Home "Icon + Name"; a new hero photo / "light background".
- Sign-off on newly public internal numbers, the referral layout, the tone of the off-topic replies and riddles.

**Owner tasks**
- Move Netlify to the client's repo/account (section 8); attach `abhinavnigam.in`, `www`, `ask.`, `knowme.`.
- Enable Netlify Forms. Rotate the Groq key. Consider Groq's paid tier.
- Delete test rows in the referral Sheet and test PDFs in the Drive folder "Google referral resumes".

**Engineering next**
- Per-page code splitting + take over pre-built pages (speed on `/bucket-list` phone, JS back under 400 kB).
- After the domain is live: full SEO/GEO audit, Search Console, Bing Webmaster, Rich Results test.
- Small: passport card repeats single-city names ("France / Paris / Paris."); chatbot voice ("I" vs "he").
- Optional: confirmation email to referral candidates; free-text when "Other" company is chosen; higher-res photo.

## 11. History (main commits)
| Commit | What |
|---|---|
| `5c48eab` | First version: VS Code–style portfolio (later moved to `/ide`) |
| `1559757` | Redesign as the minimal light site; routes; Groq-backed Ask; SEO layer |
| `d46f043` | Removed unused starter code (56 packages) |
| `ce0270e`–`7566bd5` | Client feedback on Home and Know Me; aurora; contrast |
| `dcc16d1`–`0dfc4c1` | Ask: context, voice, fallback, one Markdown knowledge file, prepared refusals, red-team fixes, riddles |
| `6d6389d`, `29dffe0` | Referral sheet backend; no "opens soon" flash |
| `f93b807` | `check:seo` build gate |
| `f58ad83`–`0cb03cb` | Travel section: map, 1826 chart, 2026 era, door, stamp book, passport scroll |
| `4d620df`–`cf3bcda` | Phone rebuild, smooth motion, no-flash loading, browser tests, reset/era/globe fixes |
| `f136945` | Blue Jio logo; Rapido card in brand yellow |
| `88189aa` | Speed pass (fonts, inline CSS, WebP, door, aurora worker); real travel list |
| `52afbf3`, `f71292e` | Ask: travel/skills/married facts; matching-sources prompt; third fallback model |
| `49fc323` | Bucket list lower half: life list and new sections (on trial) |

(Hashes are from the ZAiRO26 repo; the client repos hold the same commits with rewritten hashes.)

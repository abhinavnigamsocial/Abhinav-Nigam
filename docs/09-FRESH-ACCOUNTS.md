# 09 — Moving to fresh accounts (GitHub repo, Netlify, Claude Code)

For setting the site up from scratch under the client's own accounts. Everything the site does is in the code and in
`netlify.toml`; what lives outside the repo (environment variables, Netlify switches, domain, DNS, the Google Apps
Script) is listed here step by step. Background on how each part works: [08 — Handoff](08-HANDOFF.md).

Order: **1 fresh repo → 2 fresh Netlify site → 3 settings → 4 verify on the `.netlify.app` address → 5 domain →
6 verify on the domain → 7 retire the old site.** Keep the old site (`abhinav-n.netlify.app`) running until step 6
passes.

---

## 1. Fresh GitHub repo

The current client repo `abhinavnigam2207/abhinavnigam.in` already holds the clean history (every commit by Abhinav
Nigam). A brand-new repo pushed from it starts with only that history, so its Contributors box shows only him.

1. On the client's computer, get the code **before deleting anything**:
   ```bash
   git clone https://github.com/abhinavnigam2207/abhinavnigam.in.git abhinavnigam.in
   cd abhinavnigam.in
   git log --format="%an <%ae>" | sort | uniq -c    # should list only Abhinav Nigam
   ```
2. On GitHub (as `abhinavnigam2207`): delete the old repo (Settings → Danger zone), then **New repository**
   `abhinavnigam.in`, **empty** (no README, licence or .gitignore). Description: "Personal portfolio".
   Delete/recreate `abhinavnigamsocial/Abhinav-Nigam` the same way if that copy is still wanted.
3. Push the clone into the new repo:
   ```bash
   git remote set-url origin https://github.com/abhinavnigam2207/abhinavnigam.in.git
   git push -u origin main
   ```
4. Set the commit identity in this clone so new commits are his:
   ```bash
   git config user.name "Abhinav Nigam"
   git config user.email "14868877+abhinavnigam2207@users.noreply.github.com"
   ```
5. Commits carry **no** `Co-Authored-By` or tool-credit lines (`CLAUDE.md` says so; check before each push).

`.git/push-client.py` and the developer's repo `ZAiRO26/Abhinav-Portfolio-2026` are no longer part of the flow.

## 2. Fresh Netlify site

1. Log in to the new Netlify account → **Add new site → Import an existing project → GitHub**. Install the Netlify
   GitHub app on `abhinavnigam2207` and give it access to `abhinavnigam.in`.
2. Netlify reads `netlify.toml`, so the build settings fill themselves in. Confirm they show:
   | Setting | Value |
   |---|---|
   | Branch | `main` |
   | Build command | `pnpm run build` |
   | Publish directory | `dist/public` |
   | Functions directory | `netlify/functions` |
   | Node | 22 (`NODE_VERSION` in `netlify.toml`); pnpm 11.8 from `packageManager` in `package.json` |
3. Before the first deploy, add the environment variables (step 3), then **Deploy**.

What `netlify.toml` already sets up, nothing to click:
- `/api/*` → the one serverless function (`netlify/functions/api.ts`: Express + tRPC; health, referrals, Ask).
- Edge function `host-root` serves Ask at the root of `ask.abhinavnigam.in` and Know Me at the root of `linktree.abhinavnigam.in`. The `knowme.abhinavnigam.in` hostname still resolves to the same page when configured. `?site=main` is supported on Ask and the legacy Know Me hostname.
- Redirects: `/experiences` → `/bucket-list/`; `www.abhinavnigam.in` → `abhinavnigam.in`.
- Security headers (HSTS, CSP allowing only this site's scripts, frame and permissions policies) and cache rules
  (hashed assets and travel fonts cached for a year, coastline data for a week, pages always revalidated).
- 404 page: `dist/public/404.html` is served with HTTP 404 automatically.

## 3. Settings outside the repo

### Environment variables
Site configuration → **Environment variables** → Add. Scope at least **Functions** (or "All scopes"). Any change
needs a new deploy (Deploys → Trigger deploy).

| Variable | What | Where to get it |
|---|---|---|
| `GROQ_API_KEY` | Ask Abhinav chatbot | console.groq.com → API Keys → create a **new** key under the client's Groq account (do not reuse the key that was pasted in a chat). Free tier works; paid tier avoids "try again shortly" at busy times |
| `REFERRAL_SCRIPT_URL` | Referral form → Google Sheet | The Apps Script web app URL (ends in `/exec`). Apps Script editor → Deploy → Manage deployments |
| `REFERRAL_SCRIPT_SECRET` | Shared secret with that script | Apps Script editor → Project settings → **Script properties** → `SECRET` (paste only the value). Or re-run `setup` (see `docs/referral-sheet/README.md`) |

The Apps Script stays where it is (in the client's Google account, attached to his sheet); the new site just points at
it. Without these two variables the referral form shows "opens soon" with an email fallback.

### Netlify Forms (bucket-list suggestions)
Site configuration → **Forms** → **Enable form detection**, then redeploy. The form `life-list-suggestion` appears
under Forms after the deploy. Optional: Forms → Form notifications → email on each submission.

### Nothing else is required
No database, no build plugins, no paid add-ons. Function timeout default (10 s) is enough: Ask never retries and
falls back across three Groq models.

## 4. Verify on `<new-site>.netlify.app`

| Check | Expect |
|---|---|
| `https://<site>.netlify.app/api/health` | `{"status":"ok"}` |
| Every page: `/`, `/blog/`, `/ideologies/`, `/google-refer/`, `/ask/`, `/knowme/`, `/bucket-list/`, `/bucket-list/japan/`, `/bucket-list/japan/osaka/`, `/ide/` | opens, no console errors |
| `/no-such-page` | the 404 page, status 404 |
| Ask: "Where does Abhinav work?", "Has he been to Croatia?", "Is he married?", "Did he work at Microsoft?" | correct, cited answers; "No" for Microsoft |
| Referral form | `/api/referrals/status` returns `"ready":true`; a test submission lands in the sheet and Drive (then delete it) |
| Bucket list | door appears on first visit; 1826/2026 both work; dive into a country and Back; stamp book; life-list tabs; "On the map" and Back; send a test suggestion and see it under Forms |
| Phone | the same on a real phone (pinch zoom on the map, back swipe) |
| Automated (optional) | `pnpm build && pnpm test:e2e` locally; `node .qa/audit-life.mjs https://<site>.netlify.app https://abhinav-n.netlify.app out` |

## 5. Domain

### Linktree launch on the existing `abhinav-n` project

The Know Me routing update is live at `https://abhinav-n.netlify.app/knowme/` (deploy `6b32a42a7a985558c1515b18`). Netlify requires a primary custom domain before it accepts an alias on this project. Set `abhinavnigam.in` as the primary custom domain, then add `linktree.abhinavnigam.in` as a production alias. Keep DNS at Spaceship.

Netlify rejected the primary assignment with `custom_domain is owned by another account`. The connected Netlify account has no visible site using the domain. Ask Netlify Support to release the claim, using its `verified-for-netlify` TXT verification process, before switching the website's DNS.

In Spaceship's Advanced DNS Manager for `abhinavnigam.in`, add a CNAME with host `linktree` and target `abhinav-n.netlify.app` using the default TTL. Use the project-specific Netlify instructions for the apex and `www`; confirm any DNS ownership records in Netlify before creating them. After the alias resolves and Netlify serves HTTPS, verify that its root loads Know Me. Update the public link and canonical URLs only after the intended hosts work over HTTPS.

The release branch contains two permanent redirects for the old Netlify host. The root goes to `https://abhinavnigam.in/` and `/knowme` (including `/knowme/`) goes to `https://linktree.abhinavnigam.in/`. Keep this branch out of the Netlify production branch until both destinations work over HTTPS and serve the expected pages. Then publish the release and check the two `Location` headers on the old host.

Site configuration → **Domain management → Add a domain** → `abhinavnigam.in`, set as **primary**. Then add domain
aliases `www.abhinavnigam.in`, `ask.abhinavnigam.in`, and `linktree.abhinavnigam.in`.

DNS, either:
- **Netlify DNS** (simplest): point the registrar's nameservers to the four Netlify gives; Netlify creates every
  record and the certificates; or
- **Keep the registrar's DNS**: for the standard Netlify network, use an apex ALIAS to `apex-loadbalancer.netlify.com` or an A record to `75.2.60.5`. Use CNAME records to `<site>.netlify.app` for `www`, `linktree`, and any configured Ask alias. Use the project-specific targets shown in Netlify if they differ.

HTTPS: Netlify issues the certificate once DNS resolves (Domain management → HTTPS → Verify DNS / Provision).
After HTTPS is verified, update the site's canonical URLs, sitemap and structured data to use the public custom domains.

## 6. Verify on the domain
Repeat step 4 on `https://abhinavnigam.in`, plus: `https://www.abhinavnigam.in` redirects to the bare domain;
`https://ask.abhinavnigam.in` opens Ask and `https://linktree.abhinavnigam.in` opens Know Me. Verify that the Know Me portfolio links use the configured main site origin. Then: Google Search Console
and Bing Webmaster for `abhinavnigam.in`, submit `https://abhinavnigam.in/sitemap.xml`, run the Rich Results test.

## 7. Retire the old setup
Once step 6 passes: delete the old Netlify site `abhinav-n` (or remove its domain), and revoke/rotate any old Groq key.
The developer's repo can be archived.

---

## Prompt for the fresh Claude Code account

Open the cloned repo in Claude Code and paste this as the first message:

```text
You're continuing development of Abhinav Nigam's personal website (this repo). Before doing anything:
1. Read CLAUDE.md, docs/08-HANDOFF.md, docs/09-FRESH-ACCOUNTS.md and docs/00-README.md (the decisions log).
2. Run `pnpm install`, `pnpm check`, `pnpm test` and `pnpm build`, then `pnpm test:e2e`, and tell me the results.
3. Summarise in a few lines what the site is, how it is built and deployed, and the open items in
   docs/08-HANDOFF.md section 10.

Ground rules for all work here:
- Docs are the source of truth: for anything non-trivial, update the relevant doc in docs/ first, then the code,
  and log decisions in docs/00-README.md.
- Keep the client's fixed decisions in CLAUDE.md (light theme only, travel section rules, chatbot facts only from
  shared/knowledge.md, no flash on load).
- Make small, surgical changes; verify with the build, the tests and screenshots at phone and desktop size
  (both eras on travel pages) before telling me something is done.
- Commit only when I ask, with no Co-Authored-By or tool-credit lines; never force-push main.
- Never put secrets in files or chat; I set them in .env and in Netlify.

Then wait for my first task.
```

Remember for this new account: Claude Code's own notes ("memory") do not move between accounts. Everything it needs
is in `CLAUDE.md` and `docs/`; keep those up to date as the project changes.

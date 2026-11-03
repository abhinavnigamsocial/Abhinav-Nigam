# Abhinav Nigam — personal website

Source of **abhinavnigam.in** (preview: https://abhinav-n.netlify.app): portfolio, writing, ideologies, a Google
referral page, the **Ask Abhinav** chatbot and an interactive **bucket list / travel journal**.

React 19 · TypeScript · Vite · Express + tRPC (one Netlify function) · every route pre-rendered to static HTML.

## Quick start

```bash
pnpm install          # Node 22, pnpm 11
cp .env.example .env  # then fill in the values
pnpm dev              # http://localhost:3000
```

| Command | |
|---|---|
| `pnpm build` | knowledge file → Vite build → pre-render every route → SEO and size gate → server bundle |
| `pnpm check` | TypeScript |
| `pnpm test` | unit tests |
| `pnpm test:e2e` | browser tests against the built site (run `pnpm build` first) |
| `pnpm knowledge` | rebuild the chatbot's knowledge from `shared/knowledge.md` |

## Environment

Set in `.env` locally and in Netlify's environment settings (never in git):

- `GROQ_API_KEY` — the chatbot (Groq)
- `REFERRAL_SCRIPT_URL`, `REFERRAL_SCRIPT_SECRET` — the referral form's Google Apps Script (see `docs/referral-sheet/`)

## Docs

- [`CLAUDE.md`](CLAUDE.md) — rules for working on the project
- [`docs/08-HANDOFF.md`](docs/08-HANDOFF.md) — everything built so far, how it works, what is open
- [`docs/00-README.md`](docs/00-README.md) — spec index and decisions log

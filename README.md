# Sliding Doors

Simulate your decision futures. Paste a decision you're facing — the app extracts your choice branches, simulates your most probable life at **1 month / 1 year / 5 years** for each branch (grounded in base rates, not vibes), stages a **debate between your future selves**, and delivers a **calibrated verdict** with regret risk, reversibility, and concrete de-risking steps.

## How it works

```
decision text
   └─► /api/clarify     extract branches + clarifying questions
   └─► /api/simulate    one call per branch (parallel) → 3 horizon snapshots each
   └─► /api/debate      5-year selves argue across branches
   └─► /api/synthesize  calibrated scores + verdict
```

- **Stack**: Next.js (App Router, TypeScript, Tailwind 4)
- **LLM**: Gemini 2.5 Flash by default (free tier), pluggable OpenAI-compatible fallback
- **Storage**: localStorage only — no accounts, no database, no stored user data

## Run locally

```bash
npm install
copy .env.example .env.local   # then paste your free key from https://aistudio.google.com/apikey
npm run dev
```

Open http://localhost:3000.

## Deploy (free)

1. Push this repo to GitHub.
2. Import it at https://vercel.com/new (free Hobby plan).
3. Add `GEMINI_API_KEY` under Project → Settings → Environment Variables.
4. Deploy. Optionally attach a custom domain (~$12/yr).

## Configuration

| Variable | Required | Default | Notes |
|---|---|---|---|
| `GEMINI_API_KEY` | yes | — | free at aistudio.google.com/apikey |
| `GEMINI_MODEL` | no | `gemini-2.5-flash` | any Gemini model id |
| `LLM_PROVIDER` | no | `gemini` | set `openai` for OpenAI-compatible APIs |
| `OPENAI_API_KEY` / `OPENAI_BASE_URL` / `OPENAI_MODEL` | no | — | used when `LLM_PROVIDER=openai` |

## Disclaimer

Simulations are calibrated guesses, not prophecy. Big decisions deserve human counsel too.

# PHOSPHOR

A stock-tracking instrument panel. Next.js 14 (App Router) · Supabase · Tailwind · Vercel.
Data depth over polish — every figure on screen carries its own timestamp and source.

The design translates the telemetry chrome of [matveyan.com](https://matveyan.com) (live
cursor coordinates, session timers, market tickers as ambient decoration) into a full
CRT-phosphor instrument panel: scanlines, sweep-line hovers, tabular-numeral monospace,
and a top bar that proves the panel is alive between data polls.

## Run it

```bash
npm install
npm run dev
```

With no env vars, PHOSPHOR boots in **MOCK mode** (badge in the top-right): screen-complete
on a fictional dataset shaped exactly like the live payloads. The watchlist starts empty and
the panel prompts you to seed it from the available-instrument list (stocks / ETFs / crypto).

## Wire the live feed

Copy `.env.example` → `.env.local` and fill in what you have. Everything is optional and
degrades independently:

| Var | Role |
| --- | --- |
| `FMP_API_KEY` | Primary source: quotes, fundamentals, analyst data, RSI, earnings calendar, symbol search |
| `FINNHUB_API_KEY` | Quote fallback when FMP fails or rate-limits |
| `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` | Watchlist persistence + snapshot cache (quotes 1 min, fundamentals 24 h) |

Set up Supabase by running [`supabase/schema.sql`](supabase/schema.sql) in the SQL editor:
`watchlist (ticker, added_at)`, `snapshots (ticker, kind, indicator jsonb, fetched_at)`,
`catalysts (id, date, label, ticker)`. RLS is enabled with no public policies — the app only
touches these tables server-side. Without Supabase, caching and the watchlist fall back to
server memory (fine for dev; resets on restart).

## Architecture

```
src/lib/
  types.ts     shared payload shapes (Quote, Fundamentals, TickerData, …)
  mock.ts      fictional dataset + curated instrument universe; quotes jitter per minute
  fmp.ts       FMP fetchers (free-tier v3/v4 endpoints, ~9 per fundamentals snapshot)
  finnhub.ts   quote fallback
  data.ts      orchestrator: cache lookup → FMP → Finnhub → stale cache → mock
  verdict.ts   rule-based scoring → BUY/HOLD/SELL + conviction % + bull/bear bullets
  sectors.ts   static sector valuation baselines for the "vs sector" deltas

src/app/api/
  tickers/[ticker]   assembled TickerData (quote + fundamentals + verdict)
  watchlist          GET rows w/ quote+verdict · POST add · DELETE remove
  catalysts          upcoming events for the watchlist (earnings folded in live mode)
  search             FMP symbol search, curated list fallback
```

Notes on the honest edges:

- **Verdicts are computed, not fetched** — a weighted blend of valuation-vs-sector,
  earnings trajectory, quality, momentum, and street consensus. Subscores are shown on
  each card; hover the verdict chip for the breakdown.
- **Bull/bear cases are rule-generated from the same numbers the cards render**, so they
  can't drift from the data when the live feed lands.
- Sector deltas compare against a static large-cap baseline table (FMP's sector-multiple
  endpoints are premium-tier).
- Short interest and 30-day estimate revisions are premium on FMP's free tier → rendered
  as "—" in live mode (mock mode shows them).
- Finnhub's `/quote` lacks 52-wk range and moving averages, so momentum rows degrade to
  "—" when FMP is down and Finnhub is carrying quotes.

## Deploy (Vercel)

Push to a repo, import in Vercel, set the env vars above. API routes are
`force-dynamic`; caching lives in Supabase, so serverless instances share it.

> Mock figures are fictional. Nothing here is investment advice.

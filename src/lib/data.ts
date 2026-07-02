import type { Catalyst, Fundamentals, Quote, TickerData, WatchlistEntry } from "./types";
import { computeVerdict, deriveExtras } from "./verdict";
import { fmpConfigured, fmpFundamentals, fmpQuote } from "./fmp";
import { finnhubQuote } from "./finnhub";
import { getSupabase } from "./supabase";
import { mockCatalysts, mockFundamentals, mockQuote } from "./mock";

const QUOTE_TTL_MS = 60_000; // quotes: 1 minute
const FUND_TTL_MS = 86_400_000; // fundamentals: 24 hours

export const liveMode = () => fmpConfigured() || !!process.env.FINNHUB_API_KEY;

/* ---------- snapshot cache: Supabase `snapshots` table, in-memory fallback ---------- */

type Kind = "quote" | "fundamentals";
const mem = new Map<string, { payload: unknown; fetchedAt: number }>();

async function cacheGet<T>(kind: Kind, ticker: string, ttlMs: number): Promise<T | null> {
  const k = `${kind}:${ticker}`;
  const local = mem.get(k);
  if (local && Date.now() - local.fetchedAt < ttlMs) return local.payload as T;

  const sb = getSupabase();
  if (!sb) return null;
  const { data } = await sb
    .from("snapshots")
    .select("indicator, fetched_at")
    .eq("ticker", ticker)
    .eq("kind", kind)
    .order("fetched_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  const age = Date.now() - new Date(data.fetched_at).getTime();
  if (age >= ttlMs) return null;
  const payload = data.indicator as T;
  mem.set(k, { payload, fetchedAt: new Date(data.fetched_at).getTime() });
  return payload;
}

async function cachePut(kind: Kind, ticker: string, payload: unknown): Promise<void> {
  mem.set(`${kind}:${ticker}`, { payload, fetchedAt: Date.now() });
  const sb = getSupabase();
  if (!sb) return;
  await sb.from("snapshots").upsert(
    { ticker, kind, indicator: payload, fetched_at: new Date().toISOString() },
    { onConflict: "ticker,kind" },
  );
}

/* ---------- quotes: FMP → Finnhub → cache-stale → mock ---------- */

export async function getQuote(ticker: string): Promise<Quote | null> {
  if (!liveMode()) return mockQuote(ticker);

  const cached = await cacheGet<Quote>("quote", ticker, QUOTE_TTL_MS);
  if (cached) return { ...cached, source: "cache" };

  const live = (await fmpQuote(ticker)) ?? (await finnhubQuote(ticker));
  if (live) {
    await cachePut("quote", ticker, live);
    return live;
  }
  // both providers down: serve stale cache rather than nothing
  const stale = await cacheGet<Quote>("quote", ticker, Number.MAX_SAFE_INTEGER);
  return stale ? { ...stale, source: "cache" } : mockQuote(ticker);
}

export async function getFundamentals(ticker: string): Promise<Fundamentals | null> {
  if (!fmpConfigured()) return mockFundamentals(ticker);

  const cached = await cacheGet<Fundamentals>("fundamentals", ticker, FUND_TTL_MS);
  if (cached) return { ...cached, source: "cache" };

  const live = await fmpFundamentals(ticker);
  if (live) {
    await cachePut("fundamentals", ticker, live);
    return live;
  }
  const stale = await cacheGet<Fundamentals>("fundamentals", ticker, Number.MAX_SAFE_INTEGER);
  return stale ? { ...stale, source: "cache" } : mockFundamentals(ticker);
}

export async function getTickerData(ticker: string): Promise<TickerData | null> {
  const [quote, fundamentals] = await Promise.all([getQuote(ticker), getFundamentals(ticker)]);
  if (!quote || !fundamentals) return null;
  return {
    ticker: ticker.toUpperCase(),
    quote,
    fundamentals,
    verdict: computeVerdict(quote, fundamentals),
    derived: deriveExtras(quote, fundamentals),
  };
}

/* ---------- watchlist: Supabase table, in-memory fallback ---------- */

const g = globalThis as unknown as { __phosphorWatchlist?: Map<string, string> };
const memWatchlist = (g.__phosphorWatchlist ??= new Map<string, string>());

export async function getWatchlist(): Promise<WatchlistEntry[]> {
  const sb = getSupabase();
  if (sb) {
    const { data } = await sb.from("watchlist").select("ticker, added_at").order("added_at");
    if (data) return data.map((r) => ({ ticker: r.ticker, addedAt: r.added_at }));
  }
  return Array.from(memWatchlist.entries())
    .map(([ticker, addedAt]) => ({ ticker, addedAt }))
    .sort((a, b) => a.addedAt.localeCompare(b.addedAt));
}

export async function addToWatchlist(ticker: string): Promise<void> {
  const t = ticker.toUpperCase();
  const now = new Date().toISOString();
  const sb = getSupabase();
  if (sb) {
    await sb.from("watchlist").upsert({ ticker: t, added_at: now }, { onConflict: "ticker" });
  }
  if (!memWatchlist.has(t)) memWatchlist.set(t, now);
}

export async function removeFromWatchlist(ticker: string): Promise<void> {
  const t = ticker.toUpperCase();
  const sb = getSupabase();
  if (sb) await sb.from("watchlist").delete().eq("ticker", t);
  memWatchlist.delete(t);
}

/* ---------- catalysts: Supabase table + earnings dates, mock fallback ---------- */

export async function getCatalysts(tickers: string[]): Promise<Catalyst[]> {
  const sb = getSupabase();
  const out: Catalyst[] = [];
  if (sb && tickers.length) {
    const { data } = await sb
      .from("catalysts")
      .select("id, date, label, ticker")
      .in("ticker", tickers.map((t) => t.toUpperCase()))
      .gte("date", new Date().toISOString().slice(0, 10))
      .order("date")
      .limit(24);
    if (data) out.push(...data.map((r) => ({ ...r, id: String(r.id) })));
  }
  if (!liveMode()) return mockCatalysts(tickers);

  // In live mode, fold in next-earnings dates from cached fundamentals
  const seen = new Set(out.map((c) => `${c.ticker}:${c.date}`));
  for (const t of tickers) {
    const f = await getFundamentals(t);
    const d = f?.earnings.nextReportDate;
    if (d && !seen.has(`${t.toUpperCase()}:${d}`)) {
      out.push({ id: `earn-${t}`, date: d, label: "Earnings report", ticker: t.toUpperCase() });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

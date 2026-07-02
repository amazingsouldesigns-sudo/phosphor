import type { AnalystBlock, AssetType, Fundamentals, Quote, SearchResult } from "./types";
import { sectorAvgFor } from "./sectors";

/**
 * Financial Modeling Prep fetchers (primary data source).
 * Free-tier v3 endpoints only; anything premium (short interest) degrades to null
 * and the UI renders "—" with the rest of the card intact.
 */

const BASE = "https://financialmodelingprep.com/api";

function key(): string | null {
  return process.env.FMP_API_KEY ?? null;
}

export function fmpConfigured(): boolean {
  return !!key();
}

async function fmp<T>(path: string, params = ""): Promise<T | null> {
  const k = key();
  if (!k) return null;
  try {
    const res = await fetch(`${BASE}${path}?${params}${params ? "&" : ""}apikey=${k}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const j = await res.json();
    if (j && typeof j === "object" && "Error Message" in j) return null;
    return j as T;
  } catch {
    return null;
  }
}

const num = (v: unknown): number | null =>
  typeof v === "number" && isFinite(v) ? v : null;

export async function fmpQuote(ticker: string): Promise<Quote | null> {
  type Q = Record<string, unknown>;
  const rows = await fmp<Q[]>(`/v3/quote/${encodeURIComponent(ticker)}`);
  const q = rows?.[0];
  if (!q || num(q.price) == null) return null;
  return {
    ticker: ticker.toUpperCase(),
    price: num(q.price)!,
    change: num(q.change) ?? 0,
    changePct: num(q.changesPercentage) ?? 0,
    prevClose: num(q.previousClose),
    dayHigh: num(q.dayHigh),
    dayLow: num(q.dayLow),
    yearHigh: num(q.yearHigh),
    yearLow: num(q.yearLow),
    avg50: num(q.priceAvg50),
    avg200: num(q.priceAvg200),
    volume: num(q.volume),
    fetchedAt: new Date().toISOString(),
    source: "fmp",
  };
}

function classify(profile: Record<string, unknown> | undefined, ticker: string): AssetType {
  if (profile?.isEtf === true) return "etf";
  if (/USD$/.test(ticker) && !profile?.sector) return "crypto";
  return "stock";
}

/** One fundamentals snapshot from ~8 FMP endpoints, fetched in parallel. */
export async function fmpFundamentals(ticker: string): Promise<Fundamentals | null> {
  const t = encodeURIComponent(ticker);
  type Row = Record<string, unknown>;
  const [profile, ratios, metrics, growth, surprises, recs, ptc, calendar, rsi] =
    await Promise.all([
      fmp<Row[]>(`/v3/profile/${t}`),
      fmp<Row[]>(`/v3/ratios-ttm/${t}`),
      fmp<Row[]>(`/v3/key-metrics-ttm/${t}`),
      fmp<Row[]>(`/v3/income-statement-growth/${t}`, "limit=1"),
      fmp<Row[]>(`/v3/earnings-surprises/${t}`),
      fmp<Row[]>(`/v3/analyst-stock-recommendations/${t}`),
      fmp<Row[]>(`/v4/price-target-consensus`, `symbol=${t}`),
      fmp<Row[]>(`/v3/historical/earning_calendar/${t}`, "limit=8"),
      fmp<Row[]>(`/v3/technical_indicator/1day/${t}`, "type=rsi&period=14&limit=1"),
    ]);

  const p = profile?.[0];
  if (!p) return null;
  const r = ratios?.[0] ?? {};
  const m = metrics?.[0] ?? {};
  const g = growth?.[0] ?? {};
  const s = surprises?.[0];
  const rec = recs?.[0] ?? {};
  const pt = Array.isArray(ptc) ? ptc[0] : (ptc as Row | null);

  const today = new Date().toISOString().slice(0, 10);
  const sixMo = new Date(Date.now() + 183 * 86400000).toISOString().slice(0, 10);
  const upcoming = (calendar ?? [])
    .map((c) => String(c.date ?? ""))
    .filter((d) => d >= today)
    .sort();

  const sector = String(p.sector || (classify(p, ticker) === "crypto" ? "Crypto" : "Technology"));
  const price = num(p.price);
  const peFwd = price ? await fmpForwardPE(ticker, price) : null;

  const analyst: AnalystBlock = {
    strongBuy: num(rec.analystRatingsStrongBuy) ?? 0,
    buy: num(rec.analystRatingsbuy) ?? num(rec.analystRatingsBuy) ?? 0,
    hold: num(rec.analystRatingsHold) ?? 0,
    sell: num(rec.analystRatingsSell) ?? 0,
    strongSell: num(rec.analystRatingsStrongSell) ?? 0,
    avgPT: num(pt?.targetConsensus) ?? num(pt?.targetMedian),
    highPT: num(pt?.targetHigh),
    lowPT: num(pt?.targetLow),
  };

  return {
    ticker: ticker.toUpperCase(),
    name: String(p.companyName ?? ticker.toUpperCase()),
    sector,
    assetType: classify(p, ticker),
    valuation: {
      peTtm: num(r.peRatioTTM),
      peFwd,
      peg: num(r.priceEarningsToGrowthRatioTTM),
      ps: num(r.priceToSalesRatioTTM),
      evEbitda: num(r.enterpriseValueMultipleTTM),
      pb: num(r.priceToBookRatioTTM),
    },
    sectorAvg: sectorAvgFor(sector),
    earnings: {
      lastQPeriod: s ? String(s.date ?? "") : null,
      lastQEpsActual: num(s?.actualEarningResult),
      lastQEpsEst: num(s?.estimatedEarning),
      revYoY: num(g.growthRevenue),
      // FMP free tier has no revisions feed; leave null → UI shows "—"
      revisionsUp30d: null,
      revisionsDown30d: null,
      nextReportDate: upcoming[0] ?? null,
      reportsNext6mo: upcoming.filter((d) => d <= sixMo).length || null,
    },
    quality: {
      grossMargin: num(r.grossProfitMarginTTM),
      opMargin: num(r.operatingProfitMarginTTM),
      roe: num(r.returnOnEquityTTM),
      dToE: num(r.debtEquityRatioTTM),
      fcfTtm: num(m.freeCashFlowPerShareTTM) != null && num(p.mktCap) != null && num(p.price)
        ? (num(m.freeCashFlowPerShareTTM)! * num(p.mktCap)!) / num(p.price)!
        : null,
      cash: num(m.cashPerShareTTM) != null && num(p.mktCap) != null && num(p.price)
        ? (num(m.cashPerShareTTM)! * num(p.mktCap)!) / num(p.price)!
        : null,
    },
    momentum: {
      rsi14: num(rsi?.[0]?.rsi),
      shortInterestPct: null, // premium endpoint on FMP; rendered as "—"
      beta: num(p.beta),
    },
    analyst,
    fetchedAt: new Date().toISOString(),
    source: "fmp",
  };
}

/** Forward P/E needs the estimates endpoint; patched separately since it 403s on some plans. */
export async function fmpForwardPE(ticker: string, price: number): Promise<number | null> {
  type Row = Record<string, unknown>;
  const est = await fmp<Row[]>(`/v3/analyst-estimates/${encodeURIComponent(ticker)}`, "limit=2");
  const next = est?.find((e) => String(e.date ?? "") > new Date().toISOString().slice(0, 10)) ?? est?.[0];
  const eps = num(next?.estimatedEpsAvg);
  return eps && eps > 0 ? price / eps : null;
}

export async function fmpSearch(query: string): Promise<SearchResult[] | null> {
  type Row = Record<string, unknown>;
  const rows = await fmp<Row[]>(`/v3/search`, `query=${encodeURIComponent(query)}&limit=12`);
  if (!rows) return null;
  return rows.map((r) => {
    const sym = String(r.symbol ?? "");
    const exch = String(r.exchangeShortName ?? "");
    const assetType: AssetType = exch === "CRYPTO" ? "crypto" : exch === "ETF" ? "etf" : "stock";
    return { ticker: sym, name: String(r.name ?? sym), assetType, exchange: exch || null };
  });
}

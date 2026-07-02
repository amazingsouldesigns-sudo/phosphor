import type {
  AssetType,
  Catalyst,
  Fundamentals,
  Quote,
  SearchResult,
  TickerData,
} from "./types";
import { computeVerdict, deriveExtras } from "./verdict";
import { sectorAvgFor } from "./sectors";

/**
 * MOCK MODE dataset. Entirely fictional figures, shaped like real FMP payloads,
 * so the UI is screen-complete before any API key exists. All timestamps are
 * generated at request time so the "as of" chrome behaves like live data.
 */

interface MockDef {
  name: string;
  sector: string;
  assetType: AssetType;
  price: number;
  changePct: number; // percent points
  yearLow: number;
  yearHigh: number;
  avg50: number;
  avg200: number;
  volume: number;
  f: Omit<Fundamentals, "ticker" | "name" | "sector" | "assetType" | "sectorAvg" | "fetchedAt" | "source">;
}

const D = (days: number) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

const MOCKS: Record<string, MockDef> = {
  NVDA: {
    name: "NVIDIA Corp", sector: "Technology", assetType: "stock",
    price: 187.42, changePct: 2.31, yearLow: 98.5, yearHigh: 195.6, avg50: 172.1, avg200: 148.9, volume: 214_500_000,
    f: {
      valuation: { peTtm: 48.2, peFwd: 31.4, peg: 1.12, ps: 24.8, evEbitda: 39.5, pb: 42.1 },
      earnings: { lastQPeriod: "Q1 FY27", lastQEpsActual: 0.96, lastQEpsEst: 0.87, revYoY: 0.62, revisionsUp30d: 28, revisionsDown30d: 3, nextReportDate: D(55), reportsNext6mo: 2 },
      quality: { grossMargin: 0.75, opMargin: 0.62, roe: 0.91, dToE: 0.22, fcfTtm: 72_400_000_000, cash: 43_200_000_000 },
      momentum: { rsi14: 66.2, shortInterestPct: 0.011, beta: 1.68 },
      analyst: { strongBuy: 24, buy: 32, hold: 7, sell: 1, strongSell: 0, avgPT: 214.5, highPT: 250, lowPT: 135 },
    },
  },
  AAPL: {
    name: "Apple Inc", sector: "Technology", assetType: "stock",
    price: 228.87, changePct: -0.42, yearLow: 169.2, yearHigh: 241.3, avg50: 224.6, avg200: 215.8, volume: 48_900_000,
    f: {
      valuation: { peTtm: 34.6, peFwd: 29.8, peg: 3.4, ps: 8.7, evEbitda: 25.9, pb: 52.3 },
      earnings: { lastQPeriod: "Q2 FY26", lastQEpsActual: 1.68, lastQEpsEst: 1.65, revYoY: 0.045, revisionsUp30d: 9, revisionsDown30d: 11, nextReportDate: D(29), reportsNext6mo: 2 },
      quality: { grossMargin: 0.465, opMargin: 0.315, roe: 1.47, dToE: 1.75, fcfTtm: 104_800_000_000, cash: 62_500_000_000 },
      momentum: { rsi14: 48.7, shortInterestPct: 0.008, beta: 1.21 },
      analyst: { strongBuy: 11, buy: 21, hold: 14, sell: 3, strongSell: 1, avgPT: 244.0, highPT: 300, lowPT: 180 },
    },
  },
  MSFT: {
    name: "Microsoft Corp", sector: "Technology", assetType: "stock",
    price: 512.34, changePct: 0.88, yearLow: 385.6, yearHigh: 524.1, avg50: 496.2, avg200: 452.7, volume: 21_300_000,
    f: {
      valuation: { peTtm: 38.9, peFwd: 30.6, peg: 2.05, ps: 13.1, evEbitda: 24.7, pb: 11.4 },
      earnings: { lastQPeriod: "Q3 FY26", lastQEpsActual: 3.71, lastQEpsEst: 3.52, revYoY: 0.158, revisionsUp30d: 19, revisionsDown30d: 4, nextReportDate: D(27), reportsNext6mo: 2 },
      quality: { grossMargin: 0.698, opMargin: 0.452, roe: 0.372, dToE: 0.31, fcfTtm: 78_900_000_000, cash: 81_400_000_000 },
      momentum: { rsi14: 58.4, shortInterestPct: 0.006, beta: 0.94 },
      analyst: { strongBuy: 20, buy: 30, hold: 5, sell: 0, strongSell: 0, avgPT: 568.0, highPT: 640, lowPT: 475 },
    },
  },
  TSLA: {
    name: "Tesla Inc", sector: "Consumer Cyclical", assetType: "stock",
    price: 241.18, changePct: -3.12, yearLow: 182.0, yearHigh: 488.5, avg50: 268.4, avg200: 297.6, volume: 96_700_000,
    f: {
      valuation: { peTtm: 138.5, peFwd: 96.2, peg: 6.8, ps: 8.9, evEbitda: 68.4, pb: 10.6 },
      earnings: { lastQPeriod: "Q1 FY26", lastQEpsActual: 0.31, lastQEpsEst: 0.42, revYoY: -0.087, revisionsUp30d: 2, revisionsDown30d: 24, nextReportDate: D(21), reportsNext6mo: 2 },
      quality: { grossMargin: 0.162, opMargin: 0.038, roe: 0.062, dToE: 0.18, fcfTtm: 1_900_000_000, cash: 36_800_000_000 },
      momentum: { rsi14: 34.1, shortInterestPct: 0.031, beta: 2.31 },
      analyst: { strongBuy: 8, buy: 12, hold: 17, sell: 9, strongSell: 5, avgPT: 232.0, highPT: 400, lowPT: 120 },
    },
  },
  AMD: {
    name: "Advanced Micro Devices", sector: "Technology", assetType: "stock",
    price: 172.66, changePct: 1.44, yearLow: 93.1, yearHigh: 187.3, avg50: 161.8, avg200: 139.2, volume: 51_200_000,
    f: {
      valuation: { peTtm: 41.7, peFwd: 24.9, peg: 0.98, ps: 8.1, evEbitda: 28.3, pb: 4.6 },
      earnings: { lastQPeriod: "Q1 FY26", lastQEpsActual: 1.12, lastQEpsEst: 1.03, revYoY: 0.284, revisionsUp30d: 16, revisionsDown30d: 5, nextReportDate: D(34), reportsNext6mo: 2 },
      quality: { grossMargin: 0.53, opMargin: 0.148, roe: 0.081, dToE: 0.08, fcfTtm: 4_800_000_000, cash: 5_900_000_000 },
      momentum: { rsi14: 61.9, shortInterestPct: 0.024, beta: 1.92 },
      analyst: { strongBuy: 14, buy: 22, hold: 12, sell: 1, strongSell: 0, avgPT: 198.0, highPT: 250, lowPT: 125 },
    },
  },
  PLTR: {
    name: "Palantir Technologies", sector: "Technology", assetType: "stock",
    price: 148.92, changePct: -1.87, yearLow: 24.1, yearHigh: 158.7, avg50: 139.5, avg200: 104.3, volume: 62_800_000,
    f: {
      valuation: { peTtm: 412.0, peFwd: 218.4, peg: 8.9, ps: 92.4, evEbitda: 301.2, pb: 61.8 },
      earnings: { lastQPeriod: "Q1 FY26", lastQEpsActual: 0.13, lastQEpsEst: 0.13, revYoY: 0.39, revisionsUp30d: 12, revisionsDown30d: 8, nextReportDate: D(42), reportsNext6mo: 2 },
      quality: { grossMargin: 0.804, opMargin: 0.168, roe: 0.098, dToE: 0.05, fcfTtm: 1_250_000_000, cash: 5_200_000_000 },
      momentum: { rsi14: 71.8, shortInterestPct: 0.042, beta: 2.74 },
      analyst: { strongBuy: 3, buy: 6, hold: 15, sell: 6, strongSell: 3, avgPT: 102.0, highPT: 170, lowPT: 40 },
    },
  },
  SPY: {
    name: "SPDR S&P 500 ETF", sector: "ETF", assetType: "etf",
    price: 618.45, changePct: 0.34, yearLow: 481.8, yearHigh: 624.9, avg50: 606.1, avg200: 578.4, volume: 58_100_000,
    f: {
      valuation: { peTtm: 26.4, peFwd: 22.8, peg: 2.2, ps: 3.1, evEbitda: null, pb: 5.0 },
      earnings: { lastQPeriod: null, lastQEpsActual: null, lastQEpsEst: null, revYoY: null, revisionsUp30d: null, revisionsDown30d: null, nextReportDate: null, reportsNext6mo: null },
      quality: { grossMargin: null, opMargin: null, roe: null, dToE: null, fcfTtm: null, cash: null },
      momentum: { rsi14: 59.3, shortInterestPct: null, beta: 1.0 },
      analyst: { strongBuy: 0, buy: 0, hold: 0, sell: 0, strongSell: 0, avgPT: null, highPT: null, lowPT: null },
    },
  },
  BTCUSD: {
    name: "Bitcoin / USD", sector: "Crypto", assetType: "crypto",
    price: 118_240, changePct: 1.92, yearLow: 53_500, yearHigh: 126_800, avg50: 109_400, avg200: 98_700, volume: 31_400_000_000,
    f: {
      valuation: { peTtm: null, peFwd: null, peg: null, ps: null, evEbitda: null, pb: null },
      earnings: { lastQPeriod: null, lastQEpsActual: null, lastQEpsEst: null, revYoY: null, revisionsUp30d: null, revisionsDown30d: null, nextReportDate: null, reportsNext6mo: null },
      quality: { grossMargin: null, opMargin: null, roe: null, dToE: null, fcfTtm: null, cash: null },
      momentum: { rsi14: 62.7, shortInterestPct: null, beta: 1.45 },
      analyst: { strongBuy: 0, buy: 0, hold: 0, sell: 0, strongSell: 0, avgPT: null, highPT: null, lowPT: null },
    },
  },
};

/** Curated add-to-watchlist universe shown when no search API is configured. */
export const MOCK_UNIVERSE: SearchResult[] = [
  ...Object.entries(MOCKS).map(([ticker, m]) => ({
    ticker, name: m.name, assetType: m.assetType, exchange: m.assetType === "crypto" ? "CRYPTO" : "US",
  })),
  { ticker: "GOOGL", name: "Alphabet Inc", assetType: "stock", exchange: "US" },
  { ticker: "AMZN", name: "Amazon.com Inc", assetType: "stock", exchange: "US" },
  { ticker: "META", name: "Meta Platforms", assetType: "stock", exchange: "US" },
  { ticker: "QQQ", name: "Invesco QQQ Trust", assetType: "etf", exchange: "US" },
  { ticker: "IWM", name: "iShares Russell 2000", assetType: "etf", exchange: "US" },
  { ticker: "ETHUSD", name: "Ethereum / USD", assetType: "crypto", exchange: "CRYPTO" },
  { ticker: "SOLUSD", name: "Solana / USD", assetType: "crypto", exchange: "CRYPTO" },
];

export function isMockTicker(t: string) {
  return t.toUpperCase() in MOCKS;
}

/** Deterministic per-minute jitter so mock quotes visibly "tick" without a real feed. */
function jitter(base: number, ticker: string): number {
  const minute = Math.floor(Date.now() / 60000);
  let h = 0;
  for (const c of ticker + minute) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return base * (1 + (((h % 1000) / 1000 - 0.5) * 0.004)); // ±0.2%
}

export function mockQuote(ticker: string): Quote | null {
  const m = MOCKS[ticker.toUpperCase()];
  if (!m) return null;
  const price = jitter(m.price, ticker);
  const prevClose = m.price / (1 + m.changePct / 100);
  return {
    ticker: ticker.toUpperCase(),
    price,
    change: price - prevClose,
    changePct: (price / prevClose - 1) * 100,
    prevClose,
    dayHigh: price * 1.012,
    dayLow: price * 0.986,
    yearHigh: m.yearHigh,
    yearLow: m.yearLow,
    avg50: m.avg50,
    avg200: m.avg200,
    volume: m.volume,
    fetchedAt: new Date().toISOString(),
    source: "mock",
  };
}

export function mockFundamentals(ticker: string): Fundamentals | null {
  const m = MOCKS[ticker.toUpperCase()];
  if (!m) return null;
  return {
    ticker: ticker.toUpperCase(),
    name: m.name,
    sector: m.sector,
    assetType: m.assetType,
    valuation: m.f.valuation,
    sectorAvg: sectorAvgFor(m.sector),
    earnings: m.f.earnings,
    quality: m.f.quality,
    momentum: m.f.momentum,
    analyst: m.f.analyst,
    fetchedAt: new Date(Date.now() - 3_600_000).toISOString(), // "fetched an hour ago"
    source: "mock",
  };
}

export function mockTickerData(ticker: string): TickerData | null {
  const quote = mockQuote(ticker);
  const fundamentals = mockFundamentals(ticker);
  if (!quote || !fundamentals) return null;
  return {
    ticker: ticker.toUpperCase(),
    quote,
    fundamentals,
    verdict: computeVerdict(quote, fundamentals),
    derived: deriveExtras(quote, fundamentals),
  };
}

export function mockCatalysts(tickers: string[]): Catalyst[] {
  const set = new Set(tickers.map((t) => t.toUpperCase()));
  const all: Catalyst[] = [
    { id: "m1", date: D(21), label: "Q2 FY26 earnings", ticker: "TSLA" },
    { id: "m2", date: D(27), label: "Q4 FY26 earnings", ticker: "MSFT" },
    { id: "m3", date: D(29), label: "Q3 FY26 earnings", ticker: "AAPL" },
    { id: "m4", date: D(34), label: "Q2 FY26 earnings", ticker: "AMD" },
    { id: "m5", date: D(42), label: "Q2 FY26 earnings", ticker: "PLTR" },
    { id: "m6", date: D(55), label: "Q2 FY27 earnings", ticker: "NVDA" },
    { id: "m7", date: D(12), label: "CPI print (macro)", ticker: "SPY" },
    { id: "m8", date: D(16), label: "FOMC rate decision", ticker: "SPY" },
    { id: "m9", date: D(8), label: "Robotaxi expansion event", ticker: "TSLA" },
    { id: "m10", date: D(38), label: "GTC keynote", ticker: "NVDA" },
    { id: "m11", date: D(19), label: "ETF options expiry", ticker: "BTCUSD" },
    { id: "m12", date: D(47), label: "AIPCon developer day", ticker: "PLTR" },
  ];
  return all
    .filter((c) => set.size === 0 || set.has(c.ticker))
    .sort((a, b) => a.date.localeCompare(b.date));
}

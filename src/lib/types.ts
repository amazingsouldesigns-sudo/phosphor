export type Verdict = "BUY" | "HOLD" | "SELL";
export type DataSource = "mock" | "fmp" | "finnhub" | "cache";
export type AssetType = "stock" | "etf" | "crypto";

/** Live-ish quote. Cached 1 minute. Every figure carries fetchedAt. */
export interface Quote {
  ticker: string;
  price: number;
  change: number;
  changePct: number;
  prevClose: number | null;
  dayHigh: number | null;
  dayLow: number | null;
  yearHigh: number | null;
  yearLow: number | null;
  avg50: number | null;
  avg200: number | null;
  volume: number | null;
  fetchedAt: string; // ISO
  source: DataSource;
}

export interface ValuationBlock {
  peTtm: number | null;
  peFwd: number | null;
  peg: number | null;
  ps: number | null;
  evEbitda: number | null;
  pb: number | null;
}

export interface EarningsBlock {
  lastQPeriod: string | null; // e.g. "Q1 FY26"
  lastQEpsActual: number | null;
  lastQEpsEst: number | null;
  revYoY: number | null; // decimal, 0.42 = +42%
  revisionsUp30d: number | null;
  revisionsDown30d: number | null;
  nextReportDate: string | null; // ISO date
  reportsNext6mo: number | null;
}

export interface QualityBlock {
  grossMargin: number | null; // decimals
  opMargin: number | null;
  roe: number | null;
  dToE: number | null;
  fcfTtm: number | null; // USD
  cash: number | null; // USD
}

export interface MomentumBlock {
  rsi14: number | null;
  shortInterestPct: number | null; // decimal of float
  beta: number | null;
}

export interface AnalystBlock {
  strongBuy: number;
  buy: number;
  hold: number;
  sell: number;
  strongSell: number;
  avgPT: number | null;
  highPT: number | null;
  lowPT: number | null;
}

/** Slow-moving fundamentals. Cached 24h. */
export interface Fundamentals {
  ticker: string;
  name: string;
  sector: string;
  assetType: AssetType;
  valuation: ValuationBlock;
  sectorAvg: ValuationBlock; // sector baseline for deltas
  earnings: EarningsBlock;
  quality: QualityBlock;
  momentum: MomentumBlock;
  analyst: AnalystBlock;
  fetchedAt: string;
  source: DataSource;
}

export interface VerdictResult {
  verdict: Verdict;
  conviction: number; // 0-100
  score: number; // composite 0-100
  subscores: { valuation: number; earnings: number; quality: number; momentum: number };
  bull: string[];
  bear: string[];
}

/** Fully assembled payload for the main view. */
export interface TickerData {
  ticker: string;
  quote: Quote;
  fundamentals: Fundamentals;
  verdict: VerdictResult;
  derived: {
    vs50dma: number | null; // decimal distance from 50DMA
    vs200dma: number | null;
    pctile52wk: number | null; // 0-1 position in 52wk range
    ptUpside: number | null; // decimal vs avg PT
  };
}

export interface WatchlistEntry {
  ticker: string;
  addedAt: string;
}

/** Sidebar row = entry + light quote + verdict tag. */
export interface WatchlistRow extends WatchlistEntry {
  name: string;
  price: number | null;
  changePct: number | null;
  verdict: Verdict | null;
  fetchedAt: string | null;
}

export interface Catalyst {
  id: string;
  date: string; // ISO date
  label: string;
  ticker: string;
}

export interface SearchResult {
  ticker: string;
  name: string;
  assetType: AssetType;
  exchange: string | null;
}

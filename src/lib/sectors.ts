import type { ValuationBlock } from "./types";

/**
 * Sector valuation baselines used for the "vs sector" deltas on the Valuation card.
 * Static reference table (roughly large-cap US medians); FMP's sector-multiple
 * endpoints are premium-tier, so live mode compares against these constants too.
 */
export const SECTOR_AVERAGES: Record<string, ValuationBlock> = {
  Technology: { peTtm: 32, peFwd: 27, peg: 2.1, ps: 6.5, evEbitda: 20, pb: 7.5 },
  "Communication Services": { peTtm: 22, peFwd: 18, peg: 1.5, ps: 3.2, evEbitda: 11, pb: 3.6 },
  "Consumer Cyclical": { peTtm: 24, peFwd: 21, peg: 1.9, ps: 1.6, evEbitda: 13, pb: 4.8 },
  "Consumer Defensive": { peTtm: 21, peFwd: 19, peg: 2.6, ps: 1.3, evEbitda: 13, pb: 4.2 },
  Healthcare: { peTtm: 24, peFwd: 17, peg: 1.8, ps: 2.0, evEbitda: 14, pb: 4.0 },
  "Financial Services": { peTtm: 14, peFwd: 12, peg: 1.3, ps: 2.8, evEbitda: null, pb: 1.7 },
  Industrials: { peTtm: 23, peFwd: 20, peg: 1.9, ps: 2.0, evEbitda: 13, pb: 4.5 },
  Energy: { peTtm: 12, peFwd: 11, peg: 1.4, ps: 1.3, evEbitda: 6, pb: 1.9 },
  Utilities: { peTtm: 19, peFwd: 17, peg: 2.8, ps: 2.5, evEbitda: 12, pb: 1.9 },
  "Real Estate": { peTtm: 35, peFwd: 30, peg: 2.5, ps: 6.5, evEbitda: 17, pb: 2.2 },
  "Basic Materials": { peTtm: 18, peFwd: 16, peg: 1.7, ps: 1.6, evEbitda: 9, pb: 2.4 },
  ETF: { peTtm: 23, peFwd: 20, peg: 1.9, ps: 2.8, evEbitda: 14, pb: 4.3 },
  Crypto: { peTtm: null, peFwd: null, peg: null, ps: null, evEbitda: null, pb: null },
};

export const DEFAULT_SECTOR_AVG = SECTOR_AVERAGES["Technology"];

export function sectorAvgFor(sector: string): ValuationBlock {
  return SECTOR_AVERAGES[sector] ?? DEFAULT_SECTOR_AVG;
}

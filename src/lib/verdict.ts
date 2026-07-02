import type { Fundamentals, Quote, TickerData, Verdict, VerdictResult } from "./types";
import { fmtMoney, fmtPct, fmtNum, fmtDate } from "./format";

const clamp = (n: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n));

/** ratio vs sector: 1.0 = at sector, <1 cheaper. Missing data → neutral 50. */
function relScore(value: number | null, sector: number | null, lowerIsBetter = true): number | null {
  if (value == null || sector == null || sector === 0 || value <= 0) return null;
  const rel = value / sector;
  // rel 0.5 → 90, 1.0 → 50, 2.0 → 10 (log-ish curve)
  const s = 50 - Math.log2(rel) * 40;
  return clamp(lowerIsBetter ? s : 100 - s);
}

function avg(parts: Array<number | null>): number {
  const real = parts.filter((p): p is number => p != null);
  if (!real.length) return 50;
  return real.reduce((a, b) => a + b, 0) / real.length;
}

export function deriveExtras(quote: Quote, f: Fundamentals): TickerData["derived"] {
  const vs = (ma: number | null) => (ma && ma > 0 ? quote.price / ma - 1 : null);
  let pctile: number | null = null;
  if (quote.yearHigh != null && quote.yearLow != null && quote.yearHigh > quote.yearLow) {
    pctile = clamp(((quote.price - quote.yearLow) / (quote.yearHigh - quote.yearLow)) * 100) / 100;
  }
  const ptUpside = f.analyst.avgPT && quote.price > 0 ? f.analyst.avgPT / quote.price - 1 : null;
  return { vs50dma: vs(quote.avg50), vs200dma: vs(quote.avg200), pctile52wk: pctile, ptUpside };
}

export function computeVerdict(quote: Quote, f: Fundamentals): VerdictResult {
  const d = deriveExtras(quote, f);
  const { valuation: v, sectorAvg: sa, earnings: e, quality: q, momentum: m, analyst: a } = f;

  const valuation = avg([
    relScore(v.peTtm, sa.peTtm),
    relScore(v.peFwd, sa.peFwd),
    relScore(v.peg, sa.peg),
    relScore(v.ps, sa.ps),
    relScore(v.evEbitda, sa.evEbitda),
    relScore(v.pb, sa.pb),
  ]);

  const beat =
    e.lastQEpsActual != null && e.lastQEpsEst != null
      ? clamp(50 + ((e.lastQEpsActual - e.lastQEpsEst) / Math.max(Math.abs(e.lastQEpsEst), 0.01)) * 300)
      : null;
  const growth = e.revYoY != null ? clamp(50 + e.revYoY * 150) : null;
  const netRev =
    e.revisionsUp30d != null && e.revisionsDown30d != null && e.revisionsUp30d + e.revisionsDown30d > 0
      ? clamp(
          50 +
            ((e.revisionsUp30d - e.revisionsDown30d) / (e.revisionsUp30d + e.revisionsDown30d)) * 45,
        )
      : null;
  const earnings = avg([beat, growth, netRev]);

  const quality = avg([
    q.grossMargin != null ? clamp(q.grossMargin * 120) : null,
    q.opMargin != null ? clamp(50 + q.opMargin * 120) : null,
    q.roe != null ? clamp(45 + q.roe * 110) : null,
    q.dToE != null ? clamp(85 - q.dToE * 30) : null,
    q.fcfTtm != null ? (q.fcfTtm > 0 ? 70 : 25) : null,
  ]);

  const rsiScore =
    m.rsi14 != null ? clamp(100 - Math.abs(m.rsi14 - 57.5) * 2.6) : null; // sweet spot ~57
  const momentum = avg([
    rsiScore,
    d.vs50dma != null ? clamp(50 + d.vs50dma * 250) : null,
    d.vs200dma != null ? clamp(50 + d.vs200dma * 180) : null,
    d.pctile52wk != null ? clamp(25 + d.pctile52wk * 55) : null,
    m.shortInterestPct != null ? clamp(75 - m.shortInterestPct * 350) : null,
  ]);

  // Analyst overlay: consensus lean + PT upside
  const totalRatings = a.strongBuy + a.buy + a.hold + a.sell + a.strongSell;
  const street =
    totalRatings > 0
      ? clamp(
          ((a.strongBuy * 1 + a.buy * 0.75 + a.hold * 0.5 + a.sell * 0.25) / totalRatings) * 100,
        )
      : 50;
  const upside = d.ptUpside != null ? clamp(50 + d.ptUpside * 160) : 50;

  const score =
    valuation * 0.22 + earnings * 0.24 + quality * 0.2 + momentum * 0.18 + street * 0.08 + upside * 0.08;

  const verdict: Verdict = score >= 62 ? "BUY" : score <= 43 ? "SELL" : "HOLD";
  const conviction =
    verdict === "HOLD"
      ? Math.round(clamp(45 + Math.abs(score - 52.5) * 2, 40, 70))
      : Math.round(clamp(52 + Math.abs(score - 52.5) * 1.6, 52, 96));

  const { bull, bear } = buildCases(quote, f, d);
  return {
    verdict,
    conviction,
    score: Math.round(score),
    subscores: {
      valuation: Math.round(valuation),
      earnings: Math.round(earnings),
      quality: Math.round(quality),
      momentum: Math.round(momentum),
    },
    bull,
    bear,
  };
}

/** Rule-generated bull/bear bullets straight from the numbers, so they stay honest when live data lands. */
function buildCases(quote: Quote, f: Fundamentals, d: TickerData["derived"]) {
  const bull: string[] = [];
  const bear: string[] = [];
  const { valuation: v, sectorAvg: sa, earnings: e, quality: q, momentum: m, analyst: a } = f;
  const put = (cond: boolean | null, arr: string[], text: string) => cond && arr.push(text);

  const relPE = v.peFwd != null && sa.peFwd ? v.peFwd / sa.peFwd : null;
  put(relPE != null && relPE < 0.9, bull, `Forward P/E of ${fmtNum(v.peFwd)} sits ${fmtPct(1 - (relPE ?? 1), 0, false)} below the ${f.sector} average — market underpricing forward earnings power.`);
  put(relPE != null && relPE > 1.35, bear, `Forward P/E of ${fmtNum(v.peFwd)} runs ${fmtPct((relPE ?? 1) - 1, 0, false)} above the ${f.sector} average — priced for flawless execution.`);
  put(v.peg != null && v.peg > 0 && v.peg < 1.3, bull, `PEG of ${fmtNum(v.peg, 2)} — growth is not fully paid for at current multiples.`);
  put(v.peg != null && v.peg > 2.5, bear, `PEG of ${fmtNum(v.peg, 2)} — paying a steep premium per unit of expected growth.`);

  const surprise = e.lastQEpsActual != null && e.lastQEpsEst != null ? e.lastQEpsActual / e.lastQEpsEst - 1 : null;
  put(surprise != null && surprise > 0.03, bull, `Beat last quarter by ${fmtPct(surprise, 1, false)} on EPS (${fmtNum(e.lastQEpsActual, 2)} vs ${fmtNum(e.lastQEpsEst, 2)} est).`);
  put(surprise != null && surprise < -0.02, bear, `Missed last quarter's EPS estimate by ${fmtPct(Math.abs(surprise ?? 0), 1, false)} — execution risk is live.`);
  put(e.revYoY != null && e.revYoY > 0.15, bull, `Revenue compounding at ${fmtPct(e.revYoY, 0, false)} YoY.`);
  put(e.revYoY != null && e.revYoY < 0.02, bear, `Top line ${e.revYoY! < 0 ? "shrinking" : "roughly flat"} at ${fmtPct(e.revYoY, 1)} YoY — growth narrative under pressure.`);
  if (e.revisionsUp30d != null && e.revisionsDown30d != null) {
    put(e.revisionsUp30d > e.revisionsDown30d * 1.5, bull, `Estimate revisions trending up: ${e.revisionsUp30d} raises vs ${e.revisionsDown30d} cuts in the last 30 days.`);
    put(e.revisionsDown30d > e.revisionsUp30d * 1.5, bear, `Street cutting numbers: ${e.revisionsDown30d} downward revisions vs ${e.revisionsUp30d} raises in 30 days.`);
  }

  put(q.grossMargin != null && q.grossMargin > 0.55, bull, `Gross margin of ${fmtPct(q.grossMargin, 0, false)} signals durable pricing power.`);
  put(q.opMargin != null && q.opMargin < 0.05, bear, `Operating margin of ${fmtPct(q.opMargin, 1)} leaves little cushion in a downturn.`);
  put(q.roe != null && q.roe > 0.25, bull, `ROE of ${fmtPct(q.roe, 0, false)} — capital compounding well above cost of equity.`);
  put(q.dToE != null && q.dToE > 1.5, bear, `Debt/equity of ${fmtNum(q.dToE, 2)} — leverage amplifies any stumble.`);
  put(q.fcfTtm != null && q.cash != null && q.fcfTtm > 0 && q.cash > 1e10, bull, `${fmtMoney(q.fcfTtm)} TTM free cash flow on ${fmtMoney(q.cash)} of cash — self-funding optionality.`);
  put(q.fcfTtm != null && q.fcfTtm < 0, bear, `Burning cash: ${fmtMoney(q.fcfTtm)} TTM free cash flow.`);

  put(d.vs200dma != null && d.vs200dma > 0.05, bull, `Trading ${fmtPct(d.vs200dma, 0, false)} above the 200-day — long-term trend intact.`);
  put(d.vs200dma != null && d.vs200dma < -0.05, bear, `Trading ${fmtPct(Math.abs(d.vs200dma ?? 0), 0, false)} below the 200-day — the tape disagrees with the story.`);
  put(m.rsi14 != null && m.rsi14 > 74, bear, `RSI-14 at ${fmtNum(m.rsi14, 0)} — overbought; entries here have poor short-term odds.`);
  put(m.rsi14 != null && m.rsi14 < 32, bull, `RSI-14 at ${fmtNum(m.rsi14, 0)} — washed out; reversion setup if fundamentals hold.`);
  put(m.shortInterestPct != null && m.shortInterestPct > 0.08, bear, `${fmtPct(m.shortInterestPct, 1, false)} of float sold short — sophisticated money is betting against.`);

  put(d.ptUpside != null && d.ptUpside > 0.12, bull, `Street average target of $${fmtNum(a.avgPT, 0)} implies ${fmtPct(d.ptUpside, 0, false)} upside.`);
  put(d.ptUpside != null && d.ptUpside < -0.03, bear, `Price already ${fmtPct(Math.abs(d.ptUpside ?? 0), 0, false)} above the average analyst target of $${fmtNum(a.avgPT, 0)}.`);
  put(!!e.nextReportDate, bear.length > bull.length ? bear : bull, `Next earnings print ${fmtDate(e.nextReportDate)} is the near-term catalyst — positioning resets there.`);

  return { bull: bull.slice(0, 6), bear: bear.slice(0, 6) };
}

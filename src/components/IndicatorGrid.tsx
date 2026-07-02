"use client";

import type { ReactNode } from "react";
import type { TickerData } from "@/lib/types";
import { fmtDate, fmtDateTimeUTC, fmtMoney, fmtNum, fmtPct } from "@/lib/format";
import { Corners } from "./ui";

export default function IndicatorGrid({ data }: { data: TickerData }) {
  const { fundamentals: f, quote, derived: d, verdict } = data;
  const e = f.earnings;
  const q = f.quality;
  const m = f.momentum;

  const surprise =
    e.lastQEpsActual != null && e.lastQEpsEst != null ? e.lastQEpsActual / e.lastQEpsEst - 1 : null;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <Card title="VALUATION" score={verdict.subscores.valuation} asOf={f.fetchedAt}>
        <Val label="P/E (TTM)" v={f.valuation.peTtm} sector={f.sectorAvg.peTtm} />
        <Val label="P/E (FWD)" v={f.valuation.peFwd} sector={f.sectorAvg.peFwd} />
        <Val label="PEG" v={f.valuation.peg} sector={f.sectorAvg.peg} digits={2} />
        <Val label="P/S" v={f.valuation.ps} sector={f.sectorAvg.ps} />
        <Val label="EV/EBITDA" v={f.valuation.evEbitda} sector={f.sectorAvg.evEbitda} />
        <Val label="P/B" v={f.valuation.pb} sector={f.sectorAvg.pb} />
        <p className="mt-2 text-[9px] text-[var(--muted-2)]">
          Δ vs {f.sector} sector baseline · negative = cheaper than sector
        </p>
      </Card>

      <Card title="EARNINGS" score={verdict.subscores.earnings} asOf={f.fetchedAt}>
        <Row label={`LAST Q EPS ${e.lastQPeriod ? `(${e.lastQPeriod})` : ""}`}>
          {e.lastQEpsActual != null ? (
            <span className="whitespace-nowrap">
              <b className="num">{fmtNum(e.lastQEpsActual, 2)}</b>
              <span className="text-[var(--muted)]"> vs {fmtNum(e.lastQEpsEst, 2)}e </span>
              <Signed v={surprise} fmt={(x) => fmtPct(x, 1)} />
            </span>
          ) : (
            "—"
          )}
        </Row>
        <Row label="REVENUE YOY">
          <Signed v={e.revYoY} fmt={(x) => fmtPct(x, 1)} />
        </Row>
        <Row label="EST REVISIONS 30D">
          {e.revisionsUp30d != null && e.revisionsDown30d != null ? (
            <>
              <span className="text-[var(--up)]">▴{e.revisionsUp30d}</span>
              <span className="mx-1 text-[var(--muted-2)]">/</span>
              <span className="text-[var(--down)]">▾{e.revisionsDown30d}</span>
            </>
          ) : (
            "—"
          )}
        </Row>
        <Row label="NEXT REPORT">{e.nextReportDate ? fmtDate(e.nextReportDate) : "—"}</Row>
        <Row label="REPORTS NEXT 6MO">{e.reportsNext6mo ?? "—"}</Row>
      </Card>

      <Card title="QUALITY" score={verdict.subscores.quality} asOf={f.fetchedAt}>
        <Row label="GROSS MARGIN">{fmtPct(q.grossMargin, 1, false)}</Row>
        <Row label="OPERATING MARGIN">{fmtPct(q.opMargin, 1, false)}</Row>
        <Row label="ROE">{fmtPct(q.roe, 1, false)}</Row>
        <Row label="DEBT / EQUITY">{fmtNum(q.dToE, 2)}</Row>
        <Row label="FCF (TTM)">
          <Signed v={q.fcfTtm} fmt={fmtMoney} zeroBased />
        </Row>
        <Row label="CASH & EQUIV">{fmtMoney(q.cash)}</Row>
      </Card>

      <Card title="MOMENTUM" score={verdict.subscores.momentum} asOf={quote.fetchedAt}>
        <Row label="RSI-14">
          {m.rsi14 != null ? (
            <>
              <b className={`num ${m.rsi14 > 70 ? "text-[var(--down)]" : m.rsi14 < 30 ? "text-[var(--up)]" : ""}`}>
                {fmtNum(m.rsi14, 1)}
              </b>
              <span className="ml-1 text-[10px] text-[var(--muted-2)]">
                {m.rsi14 > 70 ? "OVERBOUGHT" : m.rsi14 < 30 ? "OVERSOLD" : "NEUTRAL"}
              </span>
            </>
          ) : (
            "—"
          )}
        </Row>
        <Row label="VS 50-DAY MA">
          <Signed v={d.vs50dma} fmt={(x) => fmtPct(x, 1)} />
        </Row>
        <Row label="VS 200-DAY MA">
          <Signed v={d.vs200dma} fmt={(x) => fmtPct(x, 1)} />
        </Row>
        <Row label="52-WK RANGE POSITION">
          {d.pctile52wk != null ? (
            <span className="flex items-center gap-2">
              <span className="relative inline-block h-2 w-24 border border-[var(--line-bright)] bg-[var(--panel-2)]">
                <span
                  className="absolute top-0 h-full w-[3px] bg-[var(--fg)]"
                  style={{ left: `calc(${(d.pctile52wk * 100).toFixed(0)}% - 1px)` }}
                />
              </span>
              <b className="num">{fmtPct(d.pctile52wk, 0, false)}</b>
            </span>
          ) : (
            "—"
          )}
        </Row>
        <Row label="SHORT INTEREST">{fmtPct(m.shortInterestPct, 1, false)}</Row>
        <Row label="BETA">{fmtNum(m.beta, 2)}</Row>
      </Card>
    </div>
  );
}

function Card({ title, score, asOf, children }: { title: string; score: number; asOf: string; children: ReactNode }) {
  return (
    <section className="panel sweepable flex flex-col p-5">
      <Corners />
      <div className="mb-3 flex items-baseline justify-between border-b border-[var(--line)] pb-2">
        <h2 className="sans text-[11px] font-bold tracking-[0.22em] text-[var(--fg)]">{title}</h2>
        <span className="num text-[10px] text-[var(--muted-2)]" title="Subscore feeding the verdict, 0–100">
          SCORE {score}/100
        </span>
      </div>
      <div className="flex-1 space-y-1.5">{children}</div>
      <div className="num mt-3 border-t border-[var(--line)] pt-1.5 text-right text-[9px] tracking-[0.1em] text-[var(--muted-2)]">
        AS OF {fmtDateTimeUTC(asOf)}
      </div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-[12px]">
      <span className="shrink-0 text-[10px] tracking-wider text-[var(--muted)]">{label}</span>
      <span className="num text-right text-[var(--text)]">{children}</span>
    </div>
  );
}

/** Valuation row with sector delta chip. */
function Val({ label, v, sector, digits = 1 }: { label: string; v: number | null; sector: number | null; digits?: number }) {
  const delta = v != null && sector != null && sector !== 0 ? v / sector - 1 : null;
  return (
    <Row label={label}>
      <b>{fmtNum(v, digits)}</b>
      {delta != null && (
        <span
          className={`ml-2 text-[10px] ${delta <= 0 ? "text-[var(--up)]" : "text-[var(--down)]"}`}
          title={`Sector baseline ${fmtNum(sector, digits)}`}
        >
          {fmtPct(delta, 0)} vs sector
        </span>
      )}
    </Row>
  );
}

/** Number colored by sign. `zeroBased` colors on >0, otherwise on >=0. */
function Signed({ v, fmt, zeroBased = false }: { v: number | null; fmt: (x: number | null) => string; zeroBased?: boolean }) {
  if (v == null) return <>—</>;
  const pos = zeroBased ? v > 0 : v >= 0;
  return <b className={`num ${pos ? "text-[var(--up)]" : "text-[var(--down)]"}`}>{fmt(v)}</b>;
}

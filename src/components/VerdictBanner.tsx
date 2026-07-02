"use client";

import type { TickerData } from "@/lib/types";
import { daysUntil, fmtDate, fmtPct, fmtPrice } from "@/lib/format";
import { Corners } from "./ui";

const verdictStyle = {
  BUY: "border-[var(--up)] text-[var(--up)]",
  HOLD: "border-[var(--hold)] text-[var(--hold)]",
  SELL: "border-[var(--down)] text-[var(--down)] glow-red",
};

/** Segments for the analyst consensus bar, strongest-buy first. */
const SEGMENTS = [
  { key: "strongBuy", label: "STRONG BUY", color: "#41d87d" },
  { key: "buy", label: "BUY", color: "#2c8f56" },
  { key: "hold", label: "HOLD", color: "#d8b46a" },
  { key: "sell", label: "SELL", color: "#b04046" },
  { key: "strongSell", label: "STRONG SELL", color: "#ff4d52" },
] as const;

export default function VerdictBanner({ data }: { data: TickerData }) {
  const { verdict, fundamentals: f, derived: d } = data;
  const a = f.analyst;
  const total = a.strongBuy + a.buy + a.hold + a.sell + a.strongSell;
  const nextEarnings = f.earnings.nextReportDate;
  const dte = daysUntil(nextEarnings);

  return (
    <div className="panel sweepable">
      <Corners />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
        <span
          className={`sans border px-4 py-1.5 text-lg font-black tracking-[0.25em] ${verdictStyle[verdict.verdict]}`}
          title={`Composite score ${verdict.score}/100 — val ${verdict.subscores.valuation} · earn ${verdict.subscores.earnings} · qual ${verdict.subscores.quality} · mom ${verdict.subscores.momentum}`}
        >
          {verdict.verdict}
        </span>

        <div className="text-[11px]">
          <div className="panel-title">CONVICTION</div>
          <div className="num text-[16px] text-[var(--fg)]">{verdict.conviction}%</div>
        </div>

        <div className="min-w-[180px] flex-1">
          <div className="panel-title mb-1.5">
            STREET CONSENSUS {total > 0 ? `[${total} ANALYSTS]` : "[NO COVERAGE]"}
          </div>
          {total > 0 ? (
            <>
              <div className="flex h-[10px] w-full overflow-hidden border border-[var(--line-bright)] bg-[var(--panel-2)]">
                {SEGMENTS.map((s) =>
                  a[s.key] > 0 ? (
                    <div
                      key={s.key}
                      title={`${s.label}: ${a[s.key]}`}
                      style={{ width: `${(a[s.key] / total) * 100}%`, background: s.color }}
                    />
                  ) : null,
                )}
              </div>
              <div className="num mt-1 flex gap-3 text-[9px] tracking-[0.08em] text-[var(--muted)]">
                {SEGMENTS.filter((s) => a[s.key] > 0).map((s) => (
                  <span key={s.key}>
                    <span style={{ color: s.color }}>■</span> {s.label} {a[s.key]}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div className="text-[11px] text-[var(--muted-2)]">— no analyst ratings for this instrument</div>
          )}
        </div>

        <div className="text-[11px]">
          <div className="panel-title">AVG PT / UPSIDE</div>
          <div className="num text-[16px] text-[var(--fg)]">
            {a.avgPT != null ? (
              <>
                ${fmtPrice(a.avgPT)}{" "}
                <span className={(d.ptUpside ?? 0) >= 0 ? "text-[var(--up)]" : "text-[var(--down)]"}>
                  {fmtPct(d.ptUpside, 1)}
                </span>
              </>
            ) : (
              "—"
            )}
          </div>
        </div>

        <div
          className={`relative border px-3 py-1.5 text-[11px] tracking-[0.1em] ${
            dte != null && dte <= 14
              ? "border-[var(--hold)] text-[var(--hold)]"
              : "border-[var(--line-bright)] text-[var(--muted)]"
          }`}
          title="Next earnings report"
        >
          <Corners />
          EARNINGS {nextEarnings ? `${fmtDate(nextEarnings)} · T-${dte}` : "—"}
        </div>
      </div>
    </div>
  );
}

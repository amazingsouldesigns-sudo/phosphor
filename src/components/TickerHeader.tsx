"use client";

import type { TickerData } from "@/lib/types";
import { fmtDateTimeUTC, fmtPctPts, fmtPrice } from "@/lib/format";

const sourceLabel: Record<string, string> = {
  fmp: "FMP LIVE",
  finnhub: "FINNHUB LIVE",
  cache: "SUPABASE CACHE",
  mock: "MOCK FEED",
};

/** Big-type header: display-weight ticker like the reference hero, telemetry line under it. */
export default function TickerHeader({ data, refreshing }: { data: TickerData; refreshing: boolean }) {
  const { quote, fundamentals: f } = data;
  const up = quote.changePct >= 0;
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-[var(--line)] pb-4">
      <div>
        <h1 className="sans glitchable cursor-default text-5xl font-black leading-none tracking-tight text-[var(--fg)]">
          {data.ticker}
        </h1>
        <div className="mt-2 text-[11px] tracking-[0.12em] text-[var(--muted)]">
          {f.name.toUpperCase()} · {f.sector.toUpperCase()}
        </div>
      </div>
      <div className="text-right">
        <div className={`num text-4xl font-bold leading-none ${up ? "text-[var(--fg)]" : "glow-red text-[var(--down)]"}`}>
          {fmtPrice(quote.price)}
        </div>
        <div className="mt-2 flex items-baseline justify-end gap-3 text-[11px]">
          <span className={`num ${up ? "text-[var(--up)]" : "text-[var(--down)]"}`}>
            {up ? "▴" : "▾"} {fmtPrice(Math.abs(quote.change))} ({fmtPctPts(quote.changePct)})
          </span>
          <span className="num tracking-[0.1em] text-[var(--muted-2)]" title="Quote timestamp">
            {refreshing
              ? "REFRESHING…"
              : `${sourceLabel[quote.source] ?? quote.source.toUpperCase()} · ${fmtDateTimeUTC(quote.fetchedAt)}`}
          </span>
        </div>
      </div>
    </div>
  );
}

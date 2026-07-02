"use client";

import { useEffect, useRef, useState } from "react";
import type { WatchlistRow } from "@/lib/types";
import { fmtPctPts, fmtPrice } from "@/lib/format";

/**
 * Bottom status bar, matched to the reference footer: market ticker segments
 * on the left (here: the whole watchlist as a scrolling tape), a pulsing
 * feed pill in the middle, and the CURSOR X/Y · SCROLL · TIME telemetry
 * readout on the right.
 */
export default function BottomBar({
  rows,
  scrollEl,
  live,
}: {
  rows: WatchlistRow[] | null;
  scrollEl: HTMLElement | null;
  live: boolean;
}) {
  const [xy, setXy] = useState({ x: 0, y: 0 });
  const [scroll, setScroll] = useState(0);
  const [t, setT] = useState(0);
  const t0 = useRef(Date.now());

  useEffect(() => {
    const onMove = (e: MouseEvent) => setXy({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", onMove);
    const id = setInterval(() => setT((Date.now() - t0.current) / 1000), 100);
    return () => {
      window.removeEventListener("mousemove", onMove);
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (!scrollEl) return;
    const onScroll = () => {
      const max = scrollEl.scrollHeight - scrollEl.clientHeight;
      setScroll(max > 0 ? scrollEl.scrollTop / max : 0);
    };
    onScroll();
    scrollEl.addEventListener("scroll", onScroll);
    return () => scrollEl.removeEventListener("scroll", onScroll);
  }, [scrollEl]);

  const items = rows ?? [];

  return (
    <footer className="relative z-10 flex h-11 shrink-0 items-stretch border-t border-[var(--line)] bg-[var(--bg)] text-[11px]">
      {items.length > 0 ? (
        <div className="marquee flex items-stretch border-r border-[var(--line)]">
          <div className="marquee-track">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex items-stretch" aria-hidden={copy === 1}>
                {items.map((r) => (
                  <TapeSegment key={`${copy}-${r.ticker}`} row={r} />
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-1 items-center border-r border-[var(--line)] px-4 text-[var(--muted-2)]">
          NO INSTRUMENTS ON TAPE
        </div>
      )}

      <div className="hidden items-center gap-2 border-r border-[var(--line)] px-5 md:flex">
        <span className={`pulse-dot text-[8px] ${live ? "text-[var(--up)]" : "text-[var(--hold)]"}`}>●</span>
        <span className="font-bold tracking-[0.2em] text-[var(--fg)]">
          {live ? "LIVE FEED" : "MOCK FEED"}
        </span>
      </div>

      <div className="num grid shrink-0 grid-cols-[auto_auto] items-center gap-x-6 gap-y-0 px-5 leading-[1.5] text-[10px] tracking-[0.12em]">
        <span className="text-[var(--muted-2)]">
          CURSOR X: <span className="text-[var(--muted)]">{xy.x}</span>
        </span>
        <span className="text-[var(--muted-2)]">
          SCROLL: <span className="text-[var(--muted)]">{scroll.toFixed(3)}</span>
        </span>
        <span className="text-[var(--muted-2)]">
          CURSOR Y: <span className="text-[var(--muted)]">{xy.y}</span>
        </span>
        <span className="text-[var(--muted-2)]">
          TIME: <span className="text-[var(--muted)]">{t.toFixed(1)}S</span>
        </span>
      </div>
    </footer>
  );
}

function TapeSegment({ row }: { row: WatchlistRow }) {
  const up = (row.changePct ?? 0) >= 0;
  return (
    <div className="flex items-center gap-2.5 border-r border-[var(--line)] px-5">
      <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--line-bright)] bg-[var(--panel-2)] text-[8px] text-[var(--muted)]">
        {row.ticker.slice(0, 1)}
      </span>
      <span className="sans font-bold tracking-[0.1em] text-[var(--fg)]">{row.ticker}</span>
      <span className="num text-[var(--muted)]">{fmtPrice(row.price)}</span>
      <span className={`num ${up ? "text-[var(--up)]" : "text-[var(--down)]"}`}>
        {up ? "▴" : "▾"}{fmtPctPts(row.changePct, 2, false)}
      </span>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import type { Catalyst, TickerData, WatchlistRow } from "@/lib/types";
import Telemetry from "./Telemetry";
import BottomBar from "./BottomBar";
import Sidebar from "./Sidebar";
import AddTicker from "./AddTicker";
import TickerHeader from "./TickerHeader";
import VerdictBanner from "./VerdictBanner";
import IndicatorGrid from "./IndicatorGrid";
import BullBear from "./BullBear";
import { Corners } from "./ui";

const POLL_MS = 60_000; // matches the server's 1-minute quote cache

export default function Dashboard() {
  const [rows, setRows] = useState<WatchlistRow[] | null>(null);
  const [catalysts, setCatalysts] = useState<Catalyst[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [data, setData] = useState<TickerData | null>(null);
  const [loadingTicker, setLoadingTicker] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [live, setLive] = useState(false);
  const [mainEl, setMainEl] = useState<HTMLElement | null>(null);

  const loadSidebar = useCallback(async () => {
    const [wl, cats] = await Promise.all([
      fetch("/api/watchlist").then((r) => r.json() as Promise<WatchlistRow[]>),
      fetch("/api/catalysts").then((r) => r.json() as Promise<Catalyst[]>),
    ]);
    setRows(wl);
    setCatalysts(cats);
    return wl;
  }, []);

  const loadTicker = useCallback(async (ticker: string, showSpinner = true) => {
    if (showSpinner) setLoadingTicker(true);
    try {
      const res = await fetch(`/api/tickers/${encodeURIComponent(ticker)}`);
      if (res.ok) {
        const json: TickerData = await res.json();
        setData(json);
        setLive(json.quote.source !== "mock");
      }
    } finally {
      setLoadingTicker(false);
    }
  }, []);

  // initial load: watchlist → auto-select first, or prompt to seed
  useEffect(() => {
    loadSidebar().then((wl) => {
      if (wl.length === 0) setAddOpen(true);
      else setSelected((s) => s ?? wl[0].ticker);
    });
  }, [loadSidebar]);

  useEffect(() => {
    if (selected) loadTicker(selected);
  }, [selected, loadTicker]);

  // 60s poll keeps quotes inside the 1-minute cache window
  useEffect(() => {
    const id = setInterval(() => {
      loadSidebar();
      if (selected) loadTicker(selected, false);
    }, POLL_MS);
    return () => clearInterval(id);
  }, [selected, loadSidebar, loadTicker]);

  const addTicker = async (ticker: string) => {
    await fetch("/api/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticker }),
    });
    const wl = await loadSidebar();
    setSelected(ticker.toUpperCase());
    if (wl.length > 0) setAddOpen(false);
  };

  const removeTicker = async (ticker: string) => {
    await fetch(`/api/watchlist?ticker=${encodeURIComponent(ticker)}`, { method: "DELETE" });
    const wl = await loadSidebar();
    if (selected === ticker) {
      setSelected(wl[0]?.ticker ?? null);
      if (!wl.length) setData(null);
    }
  };

  return (
    <div className="relative z-[1] flex h-screen flex-col">
      <Telemetry live={live} onAdd={() => setAddOpen(true)} />
      <div className="flex min-h-0 flex-1">
        <Sidebar
          rows={rows}
          catalysts={catalysts}
          selected={selected}
          onSelect={setSelected}
          onAdd={() => setAddOpen(true)}
          onRemove={removeTicker}
        />
        <main ref={setMainEl} className="min-w-0 flex-1 overflow-y-auto">
          {data ? (
            <div key={data.ticker} className="flicker-in mx-auto max-w-5xl space-y-5 p-5 pb-16">
              <TickerHeader data={data} refreshing={loadingTicker} />
              <VerdictBanner data={data} />
              <IndicatorGrid data={data} />
              <BullBear data={data} />
            </div>
          ) : (
            <EmptyState onAdd={() => setAddOpen(true)} loading={rows === null || loadingTicker} />
          )}
        </main>
      </div>
      <BottomBar rows={rows} scrollEl={mainEl} live={live} />
      {addOpen && (
        <AddTicker
          existing={(rows ?? []).map((r) => r.ticker)}
          seedPrompt={(rows ?? []).length === 0}
          onAdd={addTicker}
          onClose={() => setAddOpen(false)}
        />
      )}
    </div>
  );
}

/** Floating medallions behind the boot prompt — the reference's coin field. */
const COINS = [
  { label: "₿", size: 110, top: "12%", left: "18%", delay: 0, dur: 7 },
  { label: "Ξ", size: 84, top: "62%", left: "12%", delay: 1.2, dur: 6 },
  { label: "◎", size: 66, top: "18%", left: "72%", delay: 0.6, dur: 5.5 },
  { label: "✕", size: 92, top: "66%", left: "76%", delay: 2, dur: 8 },
  { label: "◈", size: 56, top: "40%", left: "88%", delay: 0.3, dur: 6.5 },
  { label: "$", size: 72, top: "78%", left: "42%", delay: 1.6, dur: 7.5 },
  { label: "⬡", size: 60, top: "8%", left: "46%", delay: 2.4, dur: 6 },
];

function EmptyState({ onAdd, loading }: { onAdd: () => void; loading: boolean }) {
  return (
    <div className="relative flex h-full items-center justify-center overflow-hidden">
      {COINS.map((c, i) => (
        <span
          key={i}
          className="coin"
          style={{
            width: c.size,
            height: c.size,
            top: c.top,
            left: c.left,
            fontSize: c.size * 0.38,
            animationDelay: `${c.delay}s`,
            animationDuration: `${c.dur}s`,
          }}
        >
          {c.label}
        </span>
      ))}
      <div className="relative max-w-md p-10 text-center">
        <div className="sans mb-3 text-4xl font-black tracking-tight text-[var(--fg)]">
          PHOSPHOR
        </div>
        {loading ? (
          <p className="caret text-[var(--muted)]">initializing feed</p>
        ) : (
          <>
            <p className="mb-6 text-[12px] leading-relaxed text-[var(--muted)]">
              The panel boots empty. Add stocks, ETFs or crypto
              to begin tracking.
            </p>
            <button
              onClick={onAdd}
              className="relative border border-[var(--line-bright)] px-6 py-3 text-[11px] font-bold tracking-[0.2em] text-[var(--fg)] transition-colors hover:bg-[var(--panel-2)]"
            >
              <Corners />
              INITIALIZE WATCHLIST
            </button>
          </>
        )}
      </div>
    </div>
  );
}

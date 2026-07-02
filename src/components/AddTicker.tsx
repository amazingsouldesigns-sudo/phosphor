"use client";

import { useEffect, useRef, useState } from "react";
import type { SearchResult } from "@/lib/types";
import { Corners } from "./ui";

const typeTag: Record<SearchResult["assetType"], string> = {
  stock: "STK",
  etf: "ETF",
  crypto: "CRY",
};

interface Props {
  existing: string[];
  seedPrompt: boolean; // true on first run: acts as the watchlist-seeding prompt
  onAdd: (ticker: string) => Promise<void>;
  onClose: () => void;
}

export default function AddTicker({ existing, seedPrompt, onAdd, onClose }: Props) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const have = new Set(existing.map((t) => t.toUpperCase()));

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // debounced search against /api/search (FMP when configured, curated list otherwise)
  useEffect(() => {
    const id = setTimeout(async () => {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      const j = await res.json();
      setResults(j.results ?? []);
    }, 200);
    return () => clearTimeout(id);
  }, [q]);

  const add = async (t: string) => {
    setBusy(t);
    try {
      await onAdd(t);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center bg-black/60 pt-[12vh] backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        className="panel sweepable w-[520px] max-w-[92vw]"
        onClick={(e) => e.stopPropagation()}
      >
        <Corners />
        <div className="border-b border-[var(--line)] px-4 py-3">
          <div className="sans mb-1 text-[11px] font-bold tracking-[0.22em] text-[var(--fg)]">
            {seedPrompt ? "SEED WATCHLIST — SELECT INSTRUMENTS" : "ADD INSTRUMENT"}
          </div>
          {seedPrompt && (
            <p className="mb-2 text-[11px] text-[var(--muted)]">
              The panel boots empty. Pick stocks, ETFs or crypto to track — search below or take
              one from the available list.
            </p>
          )}
          <div className="flex items-center gap-2">
            <span className="text-[var(--phos)]">&gt;</span>
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="search ticker or name…"
              className="w-full bg-transparent text-[13px] text-[var(--text)] placeholder-[var(--muted-2)] outline-none"
            />
          </div>
        </div>
        <div className="max-h-[46vh] overflow-y-auto">
          {results.length === 0 && (
            <p className="p-4 text-[11px] text-[var(--muted)]">No matches.</p>
          )}
          {results.map((r) => {
            const added = have.has(r.ticker.toUpperCase());
            return (
              <button
                key={r.ticker}
                disabled={added || busy !== null}
                onClick={() => add(r.ticker)}
                className="flex w-full items-center gap-3 px-4 py-2 text-left transition-colors hover:bg-[var(--panel-2)] disabled:cursor-default"
              >
                <span className="w-8 shrink-0 border border-[var(--line-bright)] text-center text-[9px] text-[var(--muted)]">
                  {typeTag[r.assetType]}
                </span>
                <span className="sans w-20 shrink-0 font-bold tracking-[0.06em] text-[var(--fg)]">{r.ticker}</span>
                <span className="truncate text-[12px] text-[var(--text)]">{r.name}</span>
                <span className="ml-auto shrink-0 text-[10px] text-[var(--muted-2)]">
                  {added ? "ON PANEL" : busy === r.ticker ? "ADDING…" : "[ + ]"}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex justify-between border-t border-[var(--line)] px-4 py-2 text-[10px] text-[var(--muted-2)]">
          <span>ESC to close</span>
          <button onClick={onClose} className="hover:text-[var(--text)]">
            [ CLOSE ]
          </button>
        </div>
      </div>
    </div>
  );
}

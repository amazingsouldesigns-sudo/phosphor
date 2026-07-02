"use client";

import { Eq, Mark } from "./ui";

/**
 * Top bar, matched to the reference header: logo glyph + wordmark + equalizer
 * on the left, notched nav-style items on the right.
 */
export default function Telemetry({ live, onAdd }: { live: boolean; onAdd: () => void }) {
  return (
    <header className="relative z-10 flex h-12 shrink-0 items-center gap-3 border-b border-[var(--line)] bg-[var(--bg)] px-4">
      <Mark />
      <span className="sans text-[13px] font-bold tracking-[0.22em] text-[var(--fg)]">
        PHOSPHOR
      </span>
      <Eq />
      <nav className="ml-auto flex items-center gap-7 text-[11px] font-bold tracking-[0.14em]">
        <button onClick={onAdd} className="notch glitchable text-[var(--fg)]">
          + ADD
        </button>
        <a
          href="https://financialmodelingprep.com"
          target="_blank"
          rel="noreferrer"
          className="notch glitchable hidden text-[var(--fg)] sm:inline"
        >
          FMP
        </a>
        <a
          href="https://supabase.com"
          target="_blank"
          rel="noreferrer"
          className="notch glitchable hidden text-[var(--fg)] sm:inline"
        >
          SUPABASE
        </a>
        <span
          className="notch flex items-center gap-1.5 text-[var(--muted)]"
          title={live ? "Live API feed" : "No API keys configured — fictional mock data"}
        >
          <span
            className={`pulse-dot inline-block h-[6px] w-[6px] rounded-full ${
              live ? "bg-[var(--up)]" : "bg-[var(--hold)]"
            }`}
          />
          {live ? "LIVE" : "MOCK"}
        </span>
      </nav>
    </header>
  );
}

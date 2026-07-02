"use client";

import type { Catalyst, Verdict, WatchlistRow } from "@/lib/types";
import { daysUntil, fmtDate, fmtPctPts, fmtPrice, fmtTimeUTC } from "@/lib/format";

export const verdictColor: Record<Verdict, string> = {
  BUY: "text-[var(--up)] border-[var(--up)]",
  HOLD: "text-[var(--hold)] border-[var(--hold)]",
  SELL: "text-[var(--down)] border-[var(--down)]",
};

interface Props {
  rows: WatchlistRow[] | null;
  catalysts: Catalyst[];
  selected: string | null;
  onSelect: (t: string) => void;
  onAdd: () => void;
  onRemove: (t: string) => void;
}

export default function Sidebar({ rows, catalysts, selected, onSelect, onAdd, onRemove }: Props) {
  return (
    <aside className="flex w-72 shrink-0 flex-col border-r border-[var(--line)] bg-[var(--bg)]">
      <div className="flex items-center justify-between border-b border-[var(--line)] px-3 py-2.5">
        <span className="panel-title">WATCHLIST {rows ? `[${rows.length}]` : ""}</span>
        <button
          onClick={onAdd}
          className="border border-[var(--line-bright)] px-1.5 py-0.5 text-[10px] font-bold tracking-[0.15em] text-[var(--fg)] transition-colors hover:bg-[var(--panel-2)]"
          title="Add instrument"
        >
          + ADD
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {rows === null && <p className="caret p-3 text-[11px] text-[var(--muted)]">loading</p>}
        {rows?.length === 0 && (
          <p className="p-3 text-[11px] text-[var(--muted)]">Panel empty — add instruments.</p>
        )}
        {rows?.map((r) => (
          <WatchRow
            key={r.ticker}
            row={r}
            active={r.ticker === selected}
            onSelect={() => onSelect(r.ticker)}
            onRemove={() => onRemove(r.ticker)}
          />
        ))}
      </div>

      <div className="max-h-[38%] shrink-0 border-t border-[var(--line)]">
        <div className="border-b border-[var(--line)] px-3 py-2.5">
          <span className="panel-title">CATALYST CALENDAR</span>
        </div>
        <div className="max-h-full overflow-y-auto pb-2">
          {catalysts.length === 0 && (
            <p className="p-3 text-[11px] text-[var(--muted)]">No upcoming catalysts.</p>
          )}
          {catalysts.slice(0, 14).map((c) => {
            const d = daysUntil(c.date);
            const near = d != null && d <= 14;
            return (
              <div
                key={c.id}
                className="flex items-baseline gap-2 px-3 py-1.5 text-[11px] hover:bg-[var(--panel-2)]"
              >
                <span className={`num w-14 shrink-0 ${near ? "text-[var(--hold)]" : "text-[var(--muted-2)]"}`}>
                  {fmtDate(c.date)}
                </span>
                <button
                  onClick={() => onSelect(c.ticker)}
                  className="sans shrink-0 font-bold text-[var(--fg)] hover:underline"
                >
                  {c.ticker}
                </button>
                <span className="truncate text-[var(--muted)]">{c.label}</span>
                <span className="num ml-auto shrink-0 text-[var(--muted-2)]">
                  {d != null ? `T-${d}` : ""}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}

function WatchRow({
  row,
  active,
  onSelect,
  onRemove,
}: {
  row: WatchlistRow;
  active: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const up = (row.changePct ?? 0) >= 0;
  return (
    <div
      onClick={onSelect}
      className={`group cursor-pointer border-l-2 px-3 py-2 transition-colors ${
        active
          ? "border-l-[var(--fg)] bg-[var(--panel-2)]"
          : "border-l-transparent hover:bg-[var(--panel)]"
      }`}
    >
      <div className="flex items-center gap-2">
        <span
          className={`sans text-[13px] font-bold tracking-[0.08em] ${
            active ? "text-[var(--fg)]" : "text-[var(--muted)]"
          }`}
        >
          {row.ticker}
        </span>
        {row.verdict && (
          <span className={`border px-1 text-[9px] tracking-widest ${verdictColor[row.verdict]}`}>
            {row.verdict}
          </span>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="ml-auto hidden text-[var(--muted-2)] hover:text-[var(--down)] group-hover:inline"
          title={`Remove ${row.ticker}`}
        >
          ×
        </button>
      </div>
      <div className="mt-0.5 flex items-baseline gap-2 text-[11px]">
        <span className="num text-[var(--text)]">{fmtPrice(row.price)}</span>
        <span className={`num ${up ? "text-[var(--up)]" : "text-[var(--down)]"}`}>
          {up ? "▴" : "▾"}{fmtPctPts(row.changePct, 2, false)}
        </span>
        <span className="num ml-auto text-[9px] text-[var(--muted-2)]" title="Quote timestamp (UTC)">
          {fmtTimeUTC(row.fetchedAt)}
        </span>
      </div>
    </div>
  );
}

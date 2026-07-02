"use client";

import type { TickerData } from "@/lib/types";
import { Corners } from "./ui";

/**
 * Bull/bear panels. Bullets are rule-generated server-side from the same
 * indicator payload the cards render, so the cases never drift from the data.
 */
export default function BullBear({ data }: { data: TickerData }) {
  const { bull, bear } = data.verdict;
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <CasePanel title="BULL CASE" items={bull} accent="var(--up)" marker="▴" />
      <CasePanel title="BEAR CASE" items={bear} accent="var(--down)" marker="▾" />
    </div>
  );
}

function CasePanel({
  title,
  items,
  accent,
  marker,
}: {
  title: string;
  items: string[];
  accent: string;
  marker: string;
}) {
  return (
    <section className="panel sweepable p-5" style={{ borderTopColor: accent, borderTopWidth: 2 }}>
      <Corners />
      <h2 className="sans mb-3 text-[11px] font-bold tracking-[0.22em]" style={{ color: accent }}>
        {marker} {title} [{items.length}]
      </h2>
      {items.length === 0 ? (
        <p className="text-[11px] text-[var(--muted-2)]">
          No {title.toLowerCase()} signals firing at current readings.
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((t, i) => (
            <li key={i} className="flex gap-2 text-[12px] leading-relaxed text-[var(--muted)]">
              <span className="num shrink-0 text-[10px]" style={{ color: accent }}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <span>{t}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

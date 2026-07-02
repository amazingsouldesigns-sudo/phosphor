import { NextResponse } from "next/server";
import { addToWatchlist, getQuote, getTickerData, getWatchlist, removeFromWatchlist } from "@/lib/data";
import type { WatchlistRow } from "@/lib/types";

export const dynamic = "force-dynamic";

/** GET → watchlist rows enriched with quote + verdict tag for the sidebar. */
export async function GET() {
  const entries = await getWatchlist();
  const rows: WatchlistRow[] = await Promise.all(
    entries.map(async (e) => {
      const [quote, data] = await Promise.all([getQuote(e.ticker), getTickerData(e.ticker)]);
      return {
        ...e,
        name: data?.fundamentals.name ?? e.ticker,
        price: quote?.price ?? null,
        changePct: quote?.changePct ?? null,
        verdict: data?.verdict.verdict ?? null,
        fetchedAt: quote?.fetchedAt ?? null,
      };
    }),
  );
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const { ticker } = await req.json();
  if (!ticker || typeof ticker !== "string") {
    return NextResponse.json({ error: "ticker required" }, { status: 400 });
  }
  await addToWatchlist(ticker);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const ticker = searchParams.get("ticker");
  if (!ticker) return NextResponse.json({ error: "ticker required" }, { status: 400 });
  await removeFromWatchlist(ticker);
  return NextResponse.json({ ok: true });
}

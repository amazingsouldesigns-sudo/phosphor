import { NextResponse } from "next/server";
import { fmpConfigured, fmpSearch } from "@/lib/fmp";
import { MOCK_UNIVERSE } from "@/lib/mock";

export const dynamic = "force-dynamic";

/** Symbol search for the add-to-watchlist prompt. FMP when configured, curated list otherwise. */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();

  if (fmpConfigured() && q.length >= 1) {
    const live = await fmpSearch(q);
    if (live?.length) return NextResponse.json({ results: live, source: "fmp" });
  }

  const needle = q.toUpperCase();
  const results = MOCK_UNIVERSE.filter(
    (r) => !needle || r.ticker.includes(needle) || r.name.toUpperCase().includes(needle),
  );
  return NextResponse.json({ results, source: "mock" });
}

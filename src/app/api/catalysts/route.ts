import { NextResponse } from "next/server";
import { getCatalysts, getWatchlist } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  const watchlist = await getWatchlist();
  const catalysts = await getCatalysts(watchlist.map((w) => w.ticker));
  return NextResponse.json(catalysts);
}

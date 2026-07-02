import { NextResponse } from "next/server";
import { getTickerData } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { ticker: string } }) {
  const data = await getTickerData(params.ticker);
  if (!data) {
    return NextResponse.json({ error: `No data for ${params.ticker}` }, { status: 404 });
  }
  return NextResponse.json(data);
}

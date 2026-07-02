import type { Quote } from "./types";

/** Finnhub is the quote fallback when FMP fails or rate-limits. */
export async function finnhubQuote(ticker: string): Promise<Quote | null> {
  const key = process.env.FINNHUB_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(
      `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(ticker)}&token=${key}`,
      { cache: "no-store" },
    );
    if (!res.ok) return null;
    const j = await res.json();
    if (!j || typeof j.c !== "number" || j.c === 0) return null;
    return {
      ticker: ticker.toUpperCase(),
      price: j.c,
      change: j.d ?? j.c - (j.pc ?? j.c),
      changePct: j.dp ?? 0,
      prevClose: j.pc ?? null,
      dayHigh: j.h ?? null,
      dayLow: j.l ?? null,
      yearHigh: null, // finnhub /quote doesn't carry these; momentum card degrades gracefully
      yearLow: null,
      avg50: null,
      avg200: null,
      volume: null,
      fetchedAt: new Date().toISOString(),
      source: "finnhub",
    };
  } catch {
    return null;
  }
}

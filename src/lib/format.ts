const NA = "—";

export function fmtPrice(n: number | null | undefined): string {
  if (n == null || !isFinite(n)) return NA;
  if (n >= 10000) return n.toLocaleString("en-US", { maximumFractionDigits: 0 });
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function fmtNum(n: number | null | undefined, digits = 1): string {
  if (n == null || !isFinite(n)) return NA;
  return n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

/** decimal in → "+42.0%" */
export function fmtPct(n: number | null | undefined, digits = 1, signed = true): string {
  if (n == null || !isFinite(n)) return NA;
  const v = n * 100;
  const sign = signed && v > 0 ? "+" : "";
  return `${sign}${v.toFixed(digits)}%`;
}

/** already-in-percent in → "+1.24%" */
export function fmtPctPts(n: number | null | undefined, digits = 2, signed = true): string {
  if (n == null || !isFinite(n)) return NA;
  const sign = signed && n > 0 ? "+" : "";
  return `${sign}${n.toFixed(digits)}%`;
}

/** big USD → "$28.4B" */
export function fmtMoney(n: number | null | undefined): string {
  if (n == null || !isFinite(n)) return NA;
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1e12) return `${sign}$${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(1)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(1)}M`;
  return `${sign}$${abs.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

export function fmtTimeUTC(iso: string | null | undefined): string {
  if (!iso) return NA;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return NA;
  return d.toISOString().slice(11, 19) + "Z";
}

export function fmtDateTimeUTC(iso: string | null | undefined): string {
  if (!iso) return NA;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return NA;
  return d.toISOString().slice(0, 16).replace("T", " ") + "Z";
}

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return NA;
  const d = new Date(iso + (iso.length === 10 ? "T00:00:00Z" : ""));
  if (isNaN(d.getTime())) return NA;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export function daysUntil(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const d = new Date(iso + (iso.length === 10 ? "T00:00:00Z" : ""));
  if (isNaN(d.getTime())) return null;
  return Math.ceil((d.getTime() - Date.now()) / 86400000);
}

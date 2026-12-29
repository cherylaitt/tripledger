import { getCurrency } from "./currencies";

export function formatMoney(amount: number, currency: string): string {
  const code = currency.toUpperCase();
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: code,
      maximumFractionDigits: code === "JPY" || code === "KRW" || code === "VND" ? 0 : 2,
    }).format(amount);
  } catch {
    const meta = getCurrency(code);
    const rounded = Number.isFinite(amount) ? amount.toFixed(2) : "0.00";
    return meta ? `${meta.symbol}${rounded}` : `${rounded} ${code}`;
  }
}

export function convertAmount(
  amount: number,
  from: string,
  to: string,
  rate: number | null,
): number | null {
  if (from.toUpperCase() === to.toUpperCase()) return amount;
  if (rate === null || !Number.isFinite(rate)) return null;
  return amount * rate;
}

export function monthBounds(yearMonth: string): { start: string; end: string } {
  const [y, m] = yearMonth.split("-").map(Number);
  const start = `${y}-${String(m).padStart(2, "0")}-01`;
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const end = `${y}-${String(m).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return { start, end };
}

export function currentYearMonth(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function shiftYearMonth(yearMonth: string, delta: number): string {
  const [y, m] = yearMonth.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function formatYearMonth(yearMonth: string): string {
  const [y, m] = yearMonth.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

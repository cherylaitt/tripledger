type RateCacheEntry = {
  rates: Record<string, number>;
  fetchedAt: number;
};

const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, RateCacheEntry>();

function cacheKey(date: string, base: string): string {
  return `${date}|${base.toUpperCase()}`;
}

async function fetchFrankfurter(
  date: string,
  base: string,
): Promise<Record<string, number> | null> {
  const key = cacheKey(date, base);
  const cached = cache.get(key);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.rates;
  }

  const baseUpper = base.toUpperCase();
  const path = date === "latest" ? "latest" : date;
  const url = `https://api.frankfurter.app/${path}?from=${encodeURIComponent(baseUpper)}`;

  try {
    const res = await fetch(url, { next: { revalidate: 600 } });
    if (!res.ok) {
      if (date !== "latest") {
        return fetchFrankfurter("latest", baseUpper);
      }
      return null;
    }
    const data = (await res.json()) as {
      rates?: Record<string, number>;
      base?: string;
    };
    const rates = { ...(data.rates ?? {}), [baseUpper]: 1 };
    cache.set(key, { rates, fetchedAt: Date.now() });
    return rates;
  } catch {
    if (date !== "latest") {
      return fetchFrankfurter("latest", baseUpper);
    }
    return null;
  }
}

/** Returns multiplier to convert amount FROM `from` INTO `to`. */
export async function getConversionRate(
  from: string,
  to: string,
  onDate: string,
): Promise<number | null> {
  const fromUpper = from.toUpperCase();
  const toUpper = to.toUpperCase();
  if (fromUpper === toUpper) return 1;

  // Prefer rates quoted from `to` so we get direct from→to when possible via invert,
  // or fetch from `from` and read `to`.
  const fromBase = await fetchFrankfurter(onDate, fromUpper);
  if (fromBase && typeof fromBase[toUpper] === "number") {
    return fromBase[toUpper];
  }

  const toBase = await fetchFrankfurter(onDate, toUpper);
  if (toBase && typeof toBase[fromUpper] === "number" && toBase[fromUpper] !== 0) {
    return 1 / toBase[fromUpper];
  }

  // Cross via EUR if needed
  const eur = await fetchFrankfurter(onDate, "EUR");
  if (
    eur &&
    typeof eur[fromUpper] === "number" &&
    typeof eur[toUpper] === "number" &&
    eur[fromUpper] !== 0
  ) {
    // rates are EUR→X, so X→Y = (EUR→Y) / (EUR→X)
    return eur[toUpper] / eur[fromUpper];
  }

  return null;
}

export async function getRatesForBase(
  base: string,
  onDate: string,
): Promise<Record<string, number> | null> {
  return fetchFrankfurter(onDate, base);
}

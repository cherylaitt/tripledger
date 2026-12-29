"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatMoney } from "@/lib/money";
import type { SummaryMode } from "@/lib/types";
import type { CurrencyGroup } from "@/lib/summary";

type MonthSummaryProps = {
  mode: SummaryMode;
  onModeChange: (mode: SummaryMode) => void;
  defaultCurrency: string;
  convertedTotal: number | null;
  missingRateCount: number;
  byCurrency: CurrencyGroup[];
  loading: boolean;
  expenseCount: number;
};

export function MonthSummary({
  mode,
  onModeChange,
  defaultCurrency,
  convertedTotal,
  missingRateCount,
  byCurrency,
  loading,
  expenseCount,
}: MonthSummaryProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[color-mix(in_oklch,var(--foreground)_12%,transparent)] bg-[color-mix(in_oklch,var(--surface)_88%,transparent)] px-5 py-5 shadow-[0_20px_50px_-30px_rgba(20,40,50,0.45)] backdrop-blur-sm sm:px-6">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-16 size-48 rounded-full bg-[radial-gradient(circle_at_center,var(--glow)_0%,transparent_70%)] opacity-70"
      />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Monthly total
          </p>
          {loading ? (
            <div className="mt-2 h-10 w-40 animate-pulse rounded-md bg-[color-mix(in_oklch,var(--foreground)_8%,transparent)]" />
          ) : mode === "default" ? (
            <p className="mt-1 font-[family-name:var(--font-display)] text-4xl tracking-tight text-foreground sm:text-5xl">
              {convertedTotal === null
                ? "—"
                : formatMoney(convertedTotal, defaultCurrency)}
            </p>
          ) : byCurrency.length === 0 ? (
            <p className="mt-1 font-[family-name:var(--font-display)] text-4xl tracking-tight text-foreground sm:text-5xl">
              —
            </p>
          ) : (
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {byCurrency.map((g) => (
                <li
                  key={g.currency}
                  className="font-[family-name:var(--font-display)] text-2xl tracking-tight sm:text-3xl"
                >
                  {formatMoney(g.total, g.currency)}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-sm text-muted-foreground">
            {expenseCount === 0
              ? "Nothing recorded yet"
              : `${expenseCount} expense${expenseCount === 1 ? "" : "s"}`}
            {mode === "default" && missingRateCount > 0
              ? ` · ${missingRateCount} missing rate${missingRateCount === 1 ? "" : "s"}`
              : ""}
          </p>
        </div>

        <Tabs
          value={mode}
          onValueChange={(v) => {
            if (v === "default" || v === "by-currency") onModeChange(v);
          }}
        >
          <TabsList>
            <TabsTrigger value="default">In {defaultCurrency}</TabsTrigger>
            <TabsTrigger value="by-currency">By currency</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
    </div>
  );
}

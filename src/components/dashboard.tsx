"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { LogOut, Plus, Settings } from "lucide-react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { ExpenseForm } from "@/components/expense-form";
import { ExpenseList } from "@/components/expense-list";
import { MonthNav } from "@/components/month-nav";
import { MonthSummary } from "@/components/month-summary";
import { Button, buttonVariants } from "@/components/ui/button";
import { currentYearMonth } from "@/lib/money";
import type { CurrencyGroup } from "@/lib/summary";
import type { Expense, SummaryMode } from "@/lib/types";
import { cn } from "@/lib/utils";

type SummaryResponse = {
  month: string;
  defaultCurrency: string;
  expenses: Expense[];
  convertedTotal: number | null;
  missingRateCount: number;
  byCurrency: CurrencyGroup[];
  sampleData?: boolean;
  error?: string;
};

export function Dashboard({ viewerName }: { viewerName: string }) {
  const router = useRouter();
  const [month, setMonth] = useState(currentYearMonth);
  const [mode, setMode] = useState<SummaryMode>("default");
  const [data, setData] = useState<SummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);

  const load = useCallback(async (targetMonth: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/summary?month=${encodeURIComponent(targetMonth)}`);
      const json = (await res.json()) as SummaryResponse;
      if (res.status === 401) {
        router.replace("/sign-in");
        return;
      }
      if (!res.ok) {
        throw new Error(json.error || "Failed to load summary");
      }
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void load(month);
  }, [month, load]);

  const defaultCurrency = data?.defaultCurrency ?? "USD";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
      <header className="mb-8 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-[var(--accent-ink)]">
            TripLedger
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl leading-none tracking-tight text-foreground sm:text-5xl">
            TripLedger
          </h1>
          <p className="mt-3 max-w-md text-sm text-muted-foreground sm:text-base">
            Track travel spend across currencies, {viewerName.split(" ")[0] || "traveler"}.
            Totals convert with live ECB rates.
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Link
            href="/settings"
            aria-label="Settings"
            className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}
          >
            <Settings />
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Sign out"
            onClick={() => {
              void authClient.signOut().then(() => {
                router.replace("/sign-in");
                router.refresh();
              });
            }}
          >
            <LogOut />
          </Button>
        </div>
      </header>

      {data?.sampleData ? (
        <p className="mb-4 rounded-lg bg-[color-mix(in_oklch,var(--accent)_18%,transparent)] px-3 py-2 text-xs text-[var(--accent-ink)]">
          Local preview stores accounts in SQLite and expenses in memory until Postgres is available.
        </p>
      ) : null}

      <div className="mb-5 animate-in fade-in slide-in-from-bottom-2 duration-500">
        <MonthNav month={month} onChange={setMonth} />
      </div>

      <div className="mb-6 animate-in fade-in slide-in-from-bottom-3 duration-700">
        <MonthSummary
          mode={mode}
          onModeChange={setMode}
          defaultCurrency={defaultCurrency}
          convertedTotal={data?.convertedTotal ?? null}
          missingRateCount={data?.missingRateCount ?? 0}
          byCurrency={data?.byCurrency ?? []}
          loading={loading}
          expenseCount={data?.expenses.length ?? 0}
        />
      </div>

      <div className="mb-6 flex items-center justify-between gap-3">
        <h3 className="font-[family-name:var(--font-display)] text-lg tracking-tight">
          Expenses
        </h3>
        <Button
          type="button"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus data-icon="inline-start" />
          Add expense
        </Button>
      </div>

      {error ? (
        <p className="mb-4 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <ExpenseList
        expenses={data?.expenses ?? []}
        loading={loading}
        onEdit={(expense) => {
          setEditing(expense);
          setFormOpen(true);
        }}
        onDeleted={() => void load(month)}
      />

      <ExpenseForm
        key={editing?.id ?? "new"}
        open={formOpen}
        onOpenChange={setFormOpen}
        defaultCurrency={defaultCurrency}
        expense={editing}
        onSaved={() => void load(month)}
      />
    </div>
  );
}

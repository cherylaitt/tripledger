"use client";

import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import type { Expense } from "@/lib/types";

type ExpenseListProps = {
  expenses: Expense[];
  loading: boolean;
  onEdit: (expense: Expense) => void;
  onDeleted: () => void;
};

export function ExpenseList({
  expenses,
  loading,
  onEdit,
  onDeleted,
}: ExpenseListProps) {
  async function handleDelete(expense: Expense) {
    const ok = window.confirm(`Delete ${formatMoney(expense.amount, expense.currency)}?`);
    if (!ok) return;
    const res = await fetch(`/api/expenses/${expense.id}`, { method: "DELETE" });
    if (res.ok) onDeleted();
  }

  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-16 animate-pulse rounded-lg bg-[color-mix(in_oklch,var(--foreground)_6%,transparent)]"
          />
        ))}
      </div>
    );
  }

  if (expenses.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[color-mix(in_oklch,var(--foreground)_18%,transparent)] px-5 py-10 text-center">
        <p className="font-[family-name:var(--font-display)] text-lg text-foreground">
          No expenses this month
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Add your first purchase to start tracking this trip.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-[color-mix(in_oklch,var(--foreground)_10%,transparent)]">
      {expenses.map((expense, index) => (
        <li
          key={expense.id}
          className="group flex items-start justify-between gap-3 py-4 animate-in fade-in slide-in-from-bottom-1 duration-300"
          style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="font-semibold tabular-nums tracking-tight">
                {formatMoney(expense.amount, expense.currency)}
              </span>
              <span className="text-xs uppercase tracking-wide text-muted-foreground">
                {expense.currency}
              </span>
              {expense.category ? (
                <span className="text-xs text-[var(--accent-ink)]">
                  {expense.category}
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {new Date(expense.spentOn + "T12:00:00").toLocaleDateString(undefined, {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
              {expense.note ? ` · ${expense.note}` : ""}
            </p>
          </div>
          <div className="flex shrink-0 gap-1 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Edit expense"
              onClick={() => onEdit(expense)}
            >
              <Pencil />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Delete expense"
              onClick={() => handleDelete(expense)}
            >
              <Trash2 />
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}

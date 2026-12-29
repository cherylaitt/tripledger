"use client";

import { useEffect, useState } from "react";
import { CurrencySelect } from "@/components/currency-select";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORIES } from "@/lib/currencies";
import type { Expense } from "@/lib/types";

type ExpenseFormProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultCurrency: string;
  expense?: Expense | null;
  onSaved: () => void;
};

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function ExpenseForm({
  open,
  onOpenChange,
  defaultCurrency,
  expense,
  onSaved,
}: ExpenseFormProps) {
  const editing = Boolean(expense);
  const [amount, setAmount] = useState(expense ? String(expense.amount) : "");
  const [currency, setCurrency] = useState(expense?.currency ?? defaultCurrency);
  const [spentOn, setSpentOn] = useState(expense?.spentOn ?? todayISO());
  const [category, setCategory] = useState(expense?.category ?? "Food");
  const [note, setNote] = useState(expense?.note ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const openKey = open ? `${expense?.id ?? "new"}:${defaultCurrency}` : "";
  const [seenOpenKey, setSeenOpenKey] = useState(openKey);

  function resetFromProps() {
    setAmount(expense ? String(expense.amount) : "");
    setCurrency(expense?.currency ?? defaultCurrency);
    setSpentOn(expense?.spentOn ?? todayISO());
    setCategory(expense?.category ?? "Food");
    setNote(expense?.note ?? "");
    setError(null);
    setSaving(false);
  }

  if (openKey !== seenOpenKey) {
    setSeenOpenKey(openKey);
    if (open) resetFromProps();
  }

  useEffect(() => {
    if (open || expense) return;
    setCurrency(defaultCurrency);
  }, [defaultCurrency, expense, open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      amount: Number(amount),
      currency,
      spentOn,
      category: category || null,
      note: note.trim() || null,
    };

    try {
      const res = await fetch(
        editing ? `/api/expenses/${expense!.id}` : "/api/expenses",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not save expense");
      }
      resetFromProps();
      onOpenChange(false);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save expense");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) resetFromProps();
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md" showCloseButton>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit expense" : "Add expense"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="amount">Amount</Label>
            <Input
              id="amount"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="currency">Currency</Label>
            <CurrencySelect
              id="currency"
              value={currency}
              onChange={setCurrency}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="spentOn">Date</Label>
            <Input
              id="spentOn"
              type="date"
              required
              value={spentOn}
              onChange={(e) => setSpentOn(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="category">Category</Label>
            <Select
              value={category}
              onValueChange={(v) => {
                if (typeof v === "string") setCategory(v);
              }}
            >
              <SelectTrigger id="category" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="note">Note</Label>
            <Textarea
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Coffee near the station"
              rows={2}
            />
          </div>
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : editing ? "Save changes" : "Add expense"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

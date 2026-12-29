"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { CurrencySelect } from "@/components/currency-select";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export default function SettingsPage() {
  const router = useRouter();
  const [currency, setCurrency] = useState("USD");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/preferences");
        const data = await res.json();
        if (res.status === 401) {
          router.replace("/sign-in");
          return;
        }
        if (!res.ok) throw new Error(data.error || "Failed to load preferences");
        setCurrency(data.preferences.defaultCurrency);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load");
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ defaultCurrency: currency }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save");
      setCurrency(data.preferences.defaultCurrency);
      setMessage("Default currency saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
      <Link
        href="/"
        className={cn(
          buttonVariants({ variant: "ghost", size: "sm" }),
          "mb-6 w-fit gap-1.5",
        )}
      >
        <ArrowLeft className="size-3.5" />
        Back
      </Link>

      <p className="text-xs font-medium uppercase tracking-[0.22em] text-[var(--accent-ink)]">
        TripLedger
      </p>
      <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl tracking-tight">
        Settings
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Your default currency is used when summing the month into one total.
      </p>

      <form onSubmit={handleSave} className="mt-8 grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="defaultCurrency">Default currency</Label>
          {loading ? (
            <div className="h-8 animate-pulse rounded-lg bg-[color-mix(in_oklch,var(--foreground)_8%,transparent)]" />
          ) : (
            <CurrencySelect
              id="defaultCurrency"
              value={currency}
              onChange={setCurrency}
              disabled={saving}
            />
          )}
        </div>
        {message ? (
          <p className="text-sm text-[var(--accent-ink)]">{message}</p>
        ) : null}
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={loading || saving} className="w-fit">
          {saving ? "Saving…" : "Save"}
        </Button>
      </form>
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
      <p className="text-xs font-medium uppercase tracking-[0.22em] text-[var(--accent-ink)]">
        TripLedger
      </p>
      <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl tracking-tight">
        TripLedger
      </h1>
      <p className="mt-3 max-w-md text-sm text-muted-foreground">
        The project shell is in place. Expense tracking comes in the next review steps.
      </p>
    </main>
  );
}

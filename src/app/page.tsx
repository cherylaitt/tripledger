import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getSession } from "@/lib/auth";

export default async function HomePage() {
  const session = await getSession(await headers());
  if (!session) redirect("/sign-in");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
      <p className="text-xs font-medium uppercase tracking-[0.22em] text-[var(--accent-ink)]">
        TripLedger
      </p>
      <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl tracking-tight">
        Signed in
      </h1>
      <p className="mt-3 max-w-md text-sm text-muted-foreground">
        {session.email} can use this ledger. The expense dashboard comes in a later review step.
      </p>
    </main>
  );
}

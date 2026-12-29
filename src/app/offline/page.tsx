import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function OfflinePage() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-16 pt-12 sm:px-6">
      <p className="text-xs font-medium uppercase tracking-[0.22em] text-[var(--accent-ink)]">
        TripLedger
      </p>
      <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl tracking-tight">
        You are offline
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        TripLedger needs a connection to load your expenses. Reconnect, then try
        again.
      </p>
      <Link href="/" className={cn(buttonVariants(), "mt-8 w-fit")}>
        Try again
      </Link>
    </div>
  );
}

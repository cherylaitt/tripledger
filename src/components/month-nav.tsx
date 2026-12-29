"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatYearMonth, shiftYearMonth } from "@/lib/money";

type MonthNavProps = {
  month: string;
  onChange: (month: string) => void;
};

export function MonthNav({ month, onChange }: MonthNavProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Previous month"
        onClick={() => onChange(shiftYearMonth(month, -1))}
      >
        <ChevronLeft />
      </Button>
      <h2 className="font-[family-name:var(--font-display)] text-xl tracking-tight sm:text-2xl">
        {formatYearMonth(month)}
      </h2>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Next month"
        onClick={() => onChange(shiftYearMonth(month, 1))}
      >
        <ChevronRight />
      </Button>
    </div>
  );
}

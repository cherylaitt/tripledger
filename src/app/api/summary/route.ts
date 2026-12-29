import { NextResponse } from "next/server";
import { isUnauthorized, requireSession } from "@/lib/auth";
import { isSampleData } from "@/lib/db";
import { currentYearMonth } from "@/lib/money";
import { buildMonthSummary } from "@/lib/summary";

function parseMonth(value: string | null): string | null {
  if (!value) return currentYearMonth();
  if (!/^\d{4}-\d{2}$/.test(value)) return null;
  const [y, m] = value.split("-").map(Number);
  if (m < 1 || m > 12) return null;
  return `${y}-${String(m).padStart(2, "0")}`;
}

export async function GET(request: Request) {
  const session = await requireSession(request);
  if (isUnauthorized(session)) return session;

  const month = parseMonth(new URL(request.url).searchParams.get("month"));
  if (!month) {
    return NextResponse.json({ error: "month must be YYYY-MM" }, { status: 400 });
  }

  const summary = await buildMonthSummary(session.userId, month);
  return NextResponse.json({ ...summary, sampleData: isSampleData() });
}

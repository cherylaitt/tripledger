import { NextResponse } from "next/server";
import { isUnauthorized, rejectCrossSite, requireSession } from "@/lib/auth";
import { isSupportedCurrency } from "@/lib/currencies";
import {
  createExpense,
  isSampleData,
  listExpenses,
} from "@/lib/db";
import { currentYearMonth, monthBounds } from "@/lib/money";

function parseMonth(value: string | null): string | null {
  if (!value) return currentYearMonth();
  if (!/^\d{4}-\d{2}$/.test(value)) return null;
  const [y, m] = value.split("-").map(Number);
  if (m < 1 || m > 12) return null;
  return `${y}-${String(m).padStart(2, "0")}`;
}

function isValidDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

export async function GET(request: Request) {
  const session = await requireSession(request);
  if (isUnauthorized(session)) return session;

  const { searchParams } = new URL(request.url);
  const month = parseMonth(searchParams.get("month"));
  if (!month) {
    return NextResponse.json(
      { error: "month must be YYYY-MM" },
      { status: 400 },
    );
  }

  const { start, end } = monthBounds(month);
  const expenses = await listExpenses(session.userId, start, end);
  return NextResponse.json({
    month,
    expenses,
    sampleData: isSampleData(),
  });
}

export async function POST(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const session = await requireSession(request);
  if (isUnauthorized(session)) return session;

  let body: {
    amount?: number;
    currency?: string;
    spentOn?: string;
    category?: string | null;
    note?: string | null;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const amount = Number(body.amount);
  const currency = body.currency?.trim().toUpperCase();
  const spentOn = body.spentOn?.trim();

  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { error: "amount must be a positive number" },
      { status: 400 },
    );
  }
  if (!currency || !isSupportedCurrency(currency)) {
    return NextResponse.json(
      { error: "currency must be a supported ISO code" },
      { status: 400 },
    );
  }
  if (!spentOn || !isValidDate(spentOn)) {
    return NextResponse.json(
      { error: "spentOn must be YYYY-MM-DD" },
      { status: 400 },
    );
  }

  const expense = await createExpense(session.userId, {
    amount: Math.round(amount * 100) / 100,
    currency,
    spentOn,
    category: body.category ?? null,
    note: body.note ?? null,
  });

  return NextResponse.json({ expense, sampleData: isSampleData() }, { status: 201 });
}

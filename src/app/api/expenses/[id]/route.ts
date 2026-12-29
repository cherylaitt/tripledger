import { NextResponse } from "next/server";
import { isUnauthorized, rejectCrossSite, requireSession } from "@/lib/auth";
import { isSupportedCurrency } from "@/lib/currencies";
import { deleteExpense, isSampleData, updateExpense } from "@/lib/db";

function isValidDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const session = await requireSession(request);
  if (isUnauthorized(session)) return session;

  const { id } = await context.params;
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

  const patch: {
    amount?: number;
    currency?: string;
    spentOn?: string;
    category?: string | null;
    note?: string | null;
  } = {};

  if (body.amount !== undefined) {
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "amount must be a positive number" },
        { status: 400 },
      );
    }
    patch.amount = Math.round(amount * 100) / 100;
  }
  if (body.currency !== undefined) {
    const currency = body.currency.trim().toUpperCase();
    if (!isSupportedCurrency(currency)) {
      return NextResponse.json(
        { error: "currency must be a supported ISO code" },
        { status: 400 },
      );
    }
    patch.currency = currency;
  }
  if (body.spentOn !== undefined) {
    if (!isValidDate(body.spentOn)) {
      return NextResponse.json(
        { error: "spentOn must be YYYY-MM-DD" },
        { status: 400 },
      );
    }
    patch.spentOn = body.spentOn;
  }
  if (body.category !== undefined) patch.category = body.category;
  if (body.note !== undefined) patch.note = body.note;

  const expense = await updateExpense(session.userId, id, patch);
  if (!expense) {
    return NextResponse.json({ error: "Expense not found" }, { status: 404 });
  }
  return NextResponse.json({ expense, sampleData: isSampleData() });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const blocked = rejectCrossSite(_request);
  if (blocked) return blocked;
  const session = await requireSession(_request);
  if (isUnauthorized(session)) return session;

  const { id } = await context.params;
  const deleted = await deleteExpense(session.userId, id);
  if (!deleted) {
    return NextResponse.json({ error: "Expense not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, sampleData: isSampleData() });
}

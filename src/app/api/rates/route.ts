import { NextResponse } from "next/server";
import { isUnauthorized, requireSession } from "@/lib/auth";
import { isSupportedCurrency } from "@/lib/currencies";
import { getConversionRate, getRatesForBase } from "@/lib/rates";

export async function GET(request: Request) {
  const session = await requireSession(request);
  if (isUnauthorized(session)) return session;

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from")?.trim().toUpperCase();
  const to = searchParams.get("to")?.trim().toUpperCase();
  const date = searchParams.get("date")?.trim() || "latest";
  const base = searchParams.get("base")?.trim().toUpperCase();

  if (base) {
    if (!isSupportedCurrency(base)) {
      return NextResponse.json({ error: "Unsupported base currency" }, { status: 400 });
    }
    const rates = await getRatesForBase(base, date);
    if (!rates) {
      return NextResponse.json(
        { error: "Could not fetch exchange rates" },
        { status: 502 },
      );
    }
    return NextResponse.json({ base, date, rates });
  }

  if (!from || !to || !isSupportedCurrency(from) || !isSupportedCurrency(to)) {
    return NextResponse.json(
      { error: "Provide from & to (or base) as supported currency codes" },
      { status: 400 },
    );
  }

  const rate = await getConversionRate(from, to, date);
  if (rate === null) {
    return NextResponse.json(
      { error: "Could not fetch exchange rate" },
      { status: 502 },
    );
  }

  return NextResponse.json({ from, to, date, rate });
}

import { NextResponse } from "next/server";
import { isUnauthorized, rejectCrossSite, requireSession } from "@/lib/auth";
import { isSupportedCurrency } from "@/lib/currencies";
import { getPreferences, isSampleData, setDefaultCurrency } from "@/lib/db";

export async function GET(request: Request) {
  const session = await requireSession(request);
  if (isUnauthorized(session)) return session;

  const preferences = await getPreferences(session.userId);
  return NextResponse.json({
    preferences,
    sampleData: isSampleData(),
  });
}

export async function PUT(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const session = await requireSession(request);
  if (isUnauthorized(session)) return session;

  let body: { defaultCurrency?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const currency = body.defaultCurrency?.trim().toUpperCase();
  if (!currency || !isSupportedCurrency(currency)) {
    return NextResponse.json(
      { error: "defaultCurrency must be a supported ISO currency code" },
      { status: 400 },
    );
  }

  const preferences = await setDefaultCurrency(session.userId, currency);
  return NextResponse.json({ preferences, sampleData: isSampleData() });
}

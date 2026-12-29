import { getPreferences, listExpenses } from "./db";
import { convertAmount, monthBounds } from "./money";
import { getConversionRate } from "./rates";
import type { Expense } from "./types";

export type CurrencyGroup = {
  currency: string;
  total: number;
  count: number;
};

export type MonthSummary = {
  month: string;
  defaultCurrency: string;
  expenses: Expense[];
  convertedTotal: number | null;
  convertedCount: number;
  missingRateCount: number;
  byCurrency: CurrencyGroup[];
};

export async function buildMonthSummary(
  userId: string,
  month: string,
): Promise<MonthSummary> {
  const prefs = await getPreferences(userId);
  const { start, end } = monthBounds(month);
  const expenses = await listExpenses(userId, start, end);
  const defaultCurrency = prefs.defaultCurrency;

  const groups = new Map<string, CurrencyGroup>();
  let convertedTotal = 0;
  let convertedCount = 0;
  let missingRateCount = 0;
  let anyMissing = false;

  for (const expense of expenses) {
    const g = groups.get(expense.currency) ?? {
      currency: expense.currency,
      total: 0,
      count: 0,
    };
    g.total += expense.amount;
    g.count += 1;
    groups.set(expense.currency, g);

    const rate = await getConversionRate(
      expense.currency,
      defaultCurrency,
      expense.spentOn,
    );
    const converted = convertAmount(
      expense.amount,
      expense.currency,
      defaultCurrency,
      rate,
    );
    if (converted === null) {
      missingRateCount += 1;
      anyMissing = true;
    } else {
      convertedTotal += converted;
      convertedCount += 1;
    }
  }

  const byCurrency = [...groups.values()].sort((a, b) =>
    a.currency.localeCompare(b.currency),
  );

  return {
    month,
    defaultCurrency,
    expenses,
    convertedTotal: expenses.length === 0 ? 0 : anyMissing && convertedCount === 0 ? null : convertedTotal,
    convertedCount,
    missingRateCount,
    byCurrency,
  };
}

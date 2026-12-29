export type Expense = {
  id: string;
  userId: string;
  amount: number;
  currency: string;
  spentOn: string;
  category: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
};

export type UserPreferences = {
  userId: string;
  defaultCurrency: string;
  createdAt: string;
  updatedAt: string;
};

export type ExpenseInput = {
  amount: number;
  currency: string;
  spentOn: string;
  category?: string | null;
  note?: string | null;
};

export type SummaryMode = "default" | "by-currency";

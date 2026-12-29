import { randomUUID } from "crypto";
import { Pool } from "pg";
import type { Expense, ExpenseInput, UserPreferences } from "./types";

type DbMode = "postgres" | "sample";

let pool: Pool | null = null;
let mode: DbMode | null = null;
let schemaReady = false;

type SampleState = {
  preferences: Map<string, UserPreferences>;
  expenses: Expense[];
};

declare global {
  // eslint-disable-next-line no-var
  var __tripLedgerSample: SampleState | undefined;
}

function sampleStore(): SampleState {
  if (!globalThis.__tripLedgerSample) {
    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    const userId = "user:dev";
    globalThis.__tripLedgerSample = {
      preferences: new Map([
        [
          userId,
          {
            userId,
            defaultCurrency: "USD",
            createdAt: now,
            updatedAt: now,
          },
        ],
      ]),
      expenses: [
        {
          id: randomUUID(),
          userId,
          amount: 24.5,
          currency: "EUR",
          spentOn: today,
          category: "Food",
          note: "Café lunch in Lisbon",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: randomUUID(),
          userId,
          amount: 18,
          currency: "EUR",
          spentOn: today,
          category: "Transport",
          note: "Metro day pass",
          createdAt: now,
          updatedAt: now,
        },
        {
          id: randomUUID(),
          userId,
          amount: 62,
          currency: "USD",
          spentOn: today,
          category: "Lodging",
          note: "Hostel night (sample)",
          createdAt: now,
          updatedAt: now,
        },
      ],
    };
    // Seed only the old local demo user. New Better Auth accounts start empty.

  }
  return globalThis.__tripLedgerSample;
}

function getMode(): DbMode {
  if (mode) return mode;
  mode = process.env.DATABASE_URL ? "postgres" : "sample";
  return mode;
}

export function isSampleData(): boolean {
  return getMode() === "sample";
}

function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === "false" ? false : undefined,
    });
  }
  return pool;
}

async function ensureSchema(): Promise<void> {
  if (schemaReady || getMode() !== "postgres") return;
  const client = await getPool().connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_preferences (
        user_id TEXT PRIMARY KEY,
        default_currency CHAR(3) NOT NULL DEFAULT 'USD',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS expenses (
        id UUID PRIMARY KEY,
        user_id TEXT NOT NULL,
        amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
        currency CHAR(3) NOT NULL,
        spent_on DATE NOT NULL,
        category TEXT,
        note TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS expenses_user_spent_on_idx
        ON expenses (user_id, spent_on);
    `);
    schemaReady = true;
  } finally {
    client.release();
  }
}

function mapExpense(row: Record<string, unknown>): Expense {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    amount: Number(row.amount),
    currency: String(row.currency).trim(),
    spentOn:
      row.spent_on instanceof Date
        ? row.spent_on.toISOString().slice(0, 10)
        : String(row.spent_on).slice(0, 10),
    category: row.category == null ? null : String(row.category),
    note: row.note == null ? null : String(row.note),
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at),
  };
}

function mapPreferences(row: Record<string, unknown>): UserPreferences {
  return {
    userId: String(row.user_id),
    defaultCurrency: String(row.default_currency).trim(),
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at),
  };
}

export async function getPreferences(userId: string): Promise<UserPreferences> {
  await ensureSchema();
  if (getMode() === "sample") {
    const store = sampleStore();
    const existing = store.preferences.get(userId);
    if (existing) return existing;
    const now = new Date().toISOString();
    const created: UserPreferences = {
      userId,
      defaultCurrency: "USD",
      createdAt: now,
      updatedAt: now,
    };
    store.preferences.set(userId, created);
    return created;
  }

  const result = await getPool().query(
    `INSERT INTO user_preferences (user_id, default_currency)
     VALUES ($1, 'USD')
     ON CONFLICT (user_id) DO UPDATE SET user_id = EXCLUDED.user_id
     RETURNING *`,
    [userId],
  );
  return mapPreferences(result.rows[0]);
}

export async function setDefaultCurrency(
  userId: string,
  defaultCurrency: string,
): Promise<UserPreferences> {
  await ensureSchema();
  const currency = defaultCurrency.toUpperCase();
  if (getMode() === "sample") {
    const store = sampleStore();
    const now = new Date().toISOString();
    const existing = store.preferences.get(userId);
    const next: UserPreferences = {
      userId,
      defaultCurrency: currency,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    store.preferences.set(userId, next);
    return next;
  }

  const result = await getPool().query(
    `INSERT INTO user_preferences (user_id, default_currency, updated_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (user_id) DO UPDATE
       SET default_currency = EXCLUDED.default_currency,
           updated_at = NOW()
     RETURNING *`,
    [userId, currency],
  );
  return mapPreferences(result.rows[0]);
}

export async function listExpenses(
  userId: string,
  start: string,
  end: string,
): Promise<Expense[]> {
  await ensureSchema();
  if (getMode() === "sample") {
    return sampleStore()
      .expenses.filter(
        (e) => e.userId === userId && e.spentOn >= start && e.spentOn <= end,
      )
      .sort((a, b) => {
        if (a.spentOn === b.spentOn) return b.createdAt.localeCompare(a.createdAt);
        return b.spentOn.localeCompare(a.spentOn);
      });
  }

  const result = await getPool().query(
    `SELECT * FROM expenses
     WHERE user_id = $1 AND spent_on >= $2::date AND spent_on <= $3::date
     ORDER BY spent_on DESC, created_at DESC`,
    [userId, start, end],
  );
  return result.rows.map(mapExpense);
}

export async function createExpense(
  userId: string,
  input: ExpenseInput,
): Promise<Expense> {
  await ensureSchema();
  const now = new Date().toISOString();
  const expense: Expense = {
    id: randomUUID(),
    userId,
    amount: input.amount,
    currency: input.currency.toUpperCase(),
    spentOn: input.spentOn,
    category: input.category?.trim() || null,
    note: input.note?.trim() || null,
    createdAt: now,
    updatedAt: now,
  };

  if (getMode() === "sample") {
    sampleStore().expenses.unshift(expense);
    return expense;
  }

  const result = await getPool().query(
    `INSERT INTO expenses (id, user_id, amount, currency, spent_on, category, note)
     VALUES ($1, $2, $3, $4, $5::date, $6, $7)
     RETURNING *`,
    [
      expense.id,
      userId,
      expense.amount,
      expense.currency,
      expense.spentOn,
      expense.category,
      expense.note,
    ],
  );
  return mapExpense(result.rows[0]);
}

export async function updateExpense(
  userId: string,
  id: string,
  input: Partial<ExpenseInput>,
): Promise<Expense | null> {
  await ensureSchema();
  if (getMode() === "sample") {
    const store = sampleStore();
    const idx = store.expenses.findIndex((e) => e.id === id && e.userId === userId);
    if (idx < 0) return null;
    const current = store.expenses[idx];
    const next: Expense = {
      ...current,
      amount: input.amount ?? current.amount,
      currency: input.currency ? input.currency.toUpperCase() : current.currency,
      spentOn: input.spentOn ?? current.spentOn,
      category:
        input.category === undefined
          ? current.category
          : input.category?.trim() || null,
      note: input.note === undefined ? current.note : input.note?.trim() || null,
      updatedAt: new Date().toISOString(),
    };
    store.expenses[idx] = next;
    return next;
  }

  const fields: string[] = [];
  const values: unknown[] = [];
  let i = 1;

  if (input.amount !== undefined) {
    fields.push(`amount = $${i++}`);
    values.push(input.amount);
  }
  if (input.currency !== undefined) {
    fields.push(`currency = $${i++}`);
    values.push(input.currency.toUpperCase());
  }
  if (input.spentOn !== undefined) {
    fields.push(`spent_on = $${i++}::date`);
    values.push(input.spentOn);
  }
  if (input.category !== undefined) {
    fields.push(`category = $${i++}`);
    values.push(input.category?.trim() || null);
  }
  if (input.note !== undefined) {
    fields.push(`note = $${i++}`);
    values.push(input.note?.trim() || null);
  }

  if (fields.length === 0) {
    const existing = await getPool().query(
      `SELECT * FROM expenses WHERE id = $1 AND user_id = $2`,
      [id, userId],
    );
    return existing.rows[0] ? mapExpense(existing.rows[0]) : null;
  }

  fields.push(`updated_at = NOW()`);
  values.push(id, userId);

  const result = await getPool().query(
    `UPDATE expenses SET ${fields.join(", ")}
     WHERE id = $${i++} AND user_id = $${i}
     RETURNING *`,
    values,
  );
  return result.rows[0] ? mapExpense(result.rows[0]) : null;
}

export async function deleteExpense(
  userId: string,
  id: string,
): Promise<boolean> {
  await ensureSchema();
  if (getMode() === "sample") {
    const store = sampleStore();
    const before = store.expenses.length;
    store.expenses = store.expenses.filter(
      (e) => !(e.id === id && e.userId === userId),
    );
    return store.expenses.length < before;
  }

  const result = await getPool().query(
    `DELETE FROM expenses WHERE id = $1 AND user_id = $2`,
    [id, userId],
  );
  return (result.rowCount ?? 0) > 0;
}

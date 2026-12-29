# TripLedger

Travel expense tracker for multi-currency trips. Record spends in the currency you paid, keep a home **default currency**, and view each month either converted into that default or grouped by original currency.

## Features

- Email and password accounts with Better Auth
- Installable progressive web app with an offline fallback page
- Add, edit, and delete expenses (amount, currency, date, category, note)
- Per-user default currency (Settings)
- Monthly totals with live ECB rates via [Frankfurter](https://www.frankfurter.app/) (no API key)
- Summary modes: **In default currency** or **By currency**
- Postgres when published with a database; local preview uses SQLite for accounts

## Local development

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:3847](http://127.0.0.1:3847), create an account, then add expenses. Without `DATABASE_URL`, expenses stay in memory and accounts are stored in `.data/tripledger.sqlite`.

## Publish notes

- Declares Postgres in `cursor-app.json` (`"database": "postgres"`).
- Bind `BETTER_AUTH_URL` to the published app URL.
- The auth secret is generated and stored in the database on first use.
- Schema is applied automatically on first DB use; see `migrations/`.

## Stack

Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Better Auth, Postgres (`pg`), Frankfurter FX rates.

# TripLedger

Travel expense tracker for multi-currency trips. Record spends in the currency you paid, keep a home **default currency**, and view each month either converted into that default or grouped by original currency.

## Demo

The walkthrough below is from the published app. It creates an account, adds two expenses in euros, shows the month total in the default currency and then grouped by original currency, and sets the default currency to HKD so the next expense starts in HKD.

![TripLedger demo walkthrough](docs/demo/tripledger-demo.gif)

[Open the sharper demo video](docs/demo/tripledger-demo.mp4) (about 48 seconds).

Monthly total converted into HKD:

![TripLedger monthly total converted into HKD](docs/demo/dashboard.png)

The same month grouped by original currency:

![TripLedger monthly total grouped by currency](docs/demo/by-currency.png)

Default currency saved as HKD:

![TripLedger settings with HKD as the default currency](docs/demo/settings.png)

A new expense opens on that default currency:

![Add expense form with HKD selected](docs/demo/expense-form.png)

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

## How it works

### System overview

```mermaid
flowchart LR
  Browser["Browser or installed PWA"]
  Proxy["Next.js proxy"]
  Pages["Pages: sign-in, sign-up, dashboard, settings"]
  Api["App API routes"]
  Auth["Better Auth /api/auth"]
  Db["Postgres or local stores"]
  Fx["Frankfurter ECB rates"]

  Browser --> Proxy
  Proxy --> Pages
  Proxy --> Api
  Proxy --> Auth
  Pages --> Api
  Api --> Auth
  Api --> Db
  Auth --> Db
  Api --> Fx
```

### Storage modes

```mermaid
flowchart TD
  Start["App starts"]
  HasUrl{"DATABASE_URL set?"}
  Pg["Postgres"]
  LocalAuth["SQLite file .data/tripledger.sqlite"]
  Memory["In-memory expenses and preferences"]

  Start --> HasUrl
  HasUrl -->|Yes| Pg
  HasUrl -->|No| LocalAuth
  HasUrl -->|No| Memory

  Pg --> AuthTables["Better Auth users and sessions"]
  Pg --> Ledger["user_preferences and expenses"]
  Pg --> Secret["app_runtime_secrets"]
  LocalAuth --> AuthTables
  LocalAuth --> Secret
  Memory --> Ledger
```

With Postgres, schema setup runs on first use. Without `DATABASE_URL`, accounts persist in SQLite and the ledger resets when the server restarts.

### Request gate

The proxy checks whether a session cookie is present. API routes then verify the session with Better Auth.

```mermaid
flowchart TD
  Req["Incoming request"]
  Public{"Offline page, service worker, manifest, or icons?"}
  AuthApi{"Path starts with /api/auth?"}
  Cookie{"Session cookie present?"}
  AuthPage{"Sign-in or sign-up page?"}
  Api{"API path?"}

  Req --> Public
  Public -->|Yes| Allow["Continue"]
  Public -->|No| AuthApi
  AuthApi -->|Yes| Allow
  AuthApi -->|No| Cookie
  Cookie -->|No| AuthPage
  AuthPage -->|Yes| Allow
  AuthPage -->|No| Api
  Api -->|Yes| DenyApi["401 Sign in required"]
  Api -->|No| RedirectIn["Redirect to /sign-in"]
  Cookie -->|Yes| SignedAuth{"On sign-in or sign-up?"}
  SignedAuth -->|Yes| RedirectHome["Redirect to /"]
  SignedAuth -->|No| Allow
```

State-changing requests are rejected with 403 when `Sec-Fetch-Site` is present and is neither `same-origin` nor `none`. A request with no such header is allowed.

### Sign up and sign in

```mermaid
sequenceDiagram
  actor User
  participant Form as Auth form
  participant AuthApi as /api/auth
  participant Auth as Better Auth
  participant Store as Postgres or SQLite

  User->>Form: Submit email and password
  Form->>AuthApi: Sign up or sign in
  AuthApi->>Auth: Create or check account
  Auth->>Store: Read or write user, account, session
  Auth-->>Form: Session cookie
  Form->>Form: Open the requested next path, or /
```

A new account starts with no expenses. The first preferences read creates a default currency of USD. Sign out calls Better Auth, then returns to `/sign-in`.

### Database

```mermaid
erDiagram
  AUTH_USER ||--o{ AUTH_SESSION : has
  AUTH_USER ||--o{ AUTH_ACCOUNT : has
  AUTH_USER ||--o| USER_PREFERENCES : owns
  AUTH_USER ||--o{ EXPENSES : owns

  AUTH_USER {
    text id PK
    text name
    text email
  }
  AUTH_SESSION {
    text id PK
    text userId
    text token
  }
  AUTH_ACCOUNT {
    text id PK
    text userId
    text providerId
  }
  USER_PREFERENCES {
    text user_id PK
    char default_currency
    timestamptz created_at
    timestamptz updated_at
  }
  EXPENSES {
    uuid id PK
    text user_id
    numeric amount
    char currency
    date spent_on
    text category
    text note
  }
  APP_RUNTIME_SECRETS {
    text name PK
    text value
  }
```

`user_preferences.user_id` and `expenses.user_id` store the Better Auth user id. The migration indexes expenses by user and date, and does not declare a foreign key. Every ledger query filters by the signed-in user id.

### Monthly dashboard

```mermaid
sequenceDiagram
  actor User
  participant Dash as Dashboard
  participant Summary as GET /api/summary
  participant Db as Ledger store
  participant Fx as Frankfurter

  User->>Dash: Open a month
  Dash->>Summary: month=YYYY-MM
  Summary->>Summary: Require signed-in user
  Summary->>Db: Load default currency
  Summary->>Db: Load that user's expenses for the month
  loop Each expense
    Summary->>Fx: Rate from expense currency to default, on spent date
    Summary->>Summary: Add converted amount and currency group
  end
  Summary-->>Dash: Total, groups, expenses, missing-rate count
  Dash-->>User: Show In default currency or By currency
```

The dashboard reads the month from `/api/summary`. Switching the tab only changes the display. It does not fetch again.

### Currency conversion

```mermaid
flowchart TD
  Need["Convert amount from expense currency to default currency"]
  Same{"Same currency?"}
  Direct["Fetch Frankfurter rates for the spend date, base = expense currency"]
  DirectHit{"Target rate present?"}
  Invert["Fetch rates with base = default currency and invert"]
  InvertHit{"Source rate present and non-zero?"}
  Cross["Fetch EUR rates and cross-convert"]
  CrossHit{"Both EUR rates present?"}
  Latest{"Was the spend date unavailable?"}
  Ok["Use the rate"]
  Miss["Count as a missing rate"]

  Need --> Same
  Same -->|Yes| Ok
  Same -->|No| Direct
  Direct --> DirectHit
  DirectHit -->|Yes| Ok
  DirectHit -->|No| Invert
  Invert --> InvertHit
  InvertHit -->|Yes| Ok
  InvertHit -->|No| Cross
  Cross --> CrossHit
  CrossHit -->|Yes| Ok
  CrossHit -->|No| Latest
  Latest -->|Yes| Direct
  Latest -->|No| Miss
```

Rates are cached in memory for 10 minutes. If every expense in the month lacks a rate, the converted total is shown as unavailable. If only some rates are missing, the total includes the expenses that did convert, and the dashboard shows the missing-rate count.

### Add or edit an expense

```mermaid
sequenceDiagram
  actor User
  participant Form as Expense form
  participant Api as Expense API
  participant Db as Ledger store
  participant Dash as Dashboard

  User->>Form: Open add or edit
  Form->>Form: New expense starts on the default currency
  User->>Form: Save amount, currency, date, category, note
  Form->>Api: POST /api/expenses or PATCH /api/expenses/id
  Api->>Api: Reject cross-site writes
  Api->>Api: Require session
  Api->>Api: Validate amount, supported currency, and date
  Api->>Db: Insert or update only if user_id matches
  Api-->>Form: Saved expense
  Form->>Form: Clear the form
  Form->>Dash: Reload /api/summary
```

An edit or delete that does not match both the expense id and the signed-in user returns 404.

### Delete an expense

```mermaid
sequenceDiagram
  actor User
  participant List as Expense list
  participant Api as DELETE /api/expenses/id
  participant Db as Ledger store
  participant Dash as Dashboard

  User->>List: Delete and confirm
  List->>Api: DELETE
  Api->>Api: Reject cross-site writes and require session
  Api->>Db: Delete where id and user_id match
  Api-->>List: ok
  List->>Dash: Reload the month summary
```

### Default currency

```mermaid
sequenceDiagram
  actor User
  participant Settings as Settings page
  participant Api as /api/preferences
  participant Db as Ledger store

  User->>Settings: Open settings
  Settings->>Api: GET
  Api->>Db: Read or create preferences for this user
  Api-->>Settings: defaultCurrency
  User->>Settings: Choose a currency and save
  Settings->>Api: PUT defaultCurrency
  Api->>Api: Require a supported currency
  Api->>Db: Upsert this user's default currency
  Api-->>Settings: Saved
```

The next new expense uses that default currency. The monthly converted total also uses it.

### Install and offline fallback

```mermaid
flowchart TD
  Load["Page loads"]
  Secure{"Service worker supported and secure context?"}
  Register["Register /sw.js"]
  Precache["Cache offline page and icons"]
  Nav{"Page navigation fails?"}
  Offline["Show cached offline page"]
  Static["Cache Next static files and icons after a successful fetch"]
  Api["API requests always go to the network"]

  Load --> Secure
  Secure -->|Yes| Register
  Register --> Precache
  Precache --> Nav
  Nav -->|Yes| Offline
  Nav -->|No| Static
  Precache --> Api
```

The service worker ignores non-GET requests, other origins, and `/api/` paths. The manifest sets `start_url` to `/` and `display` to `standalone`.

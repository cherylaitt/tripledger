import { randomBytes } from "crypto";
import { mkdirSync } from "fs";
import path from "path";
import type BetterSqlite3 from "better-sqlite3";
import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { nextCookies } from "better-auth/next-js";
import { Pool } from "pg";
import { authBaseUrl, normalizeAuthUrl } from "./auth-url";

const LOCAL_AUTH_URL = "http://127.0.0.1:3847";
const PUBLISHED_AUTH_URL = "https://tripledger.apps.grok.bot";

let authPromise: ReturnType<typeof createAuth> | null = null;
let pgPool: Pool | null = null;
let sqlite: BetterSqlite3.Database | null = null;

function usesPostgres(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

function getPgPool(): Pool {
  if (!pgPool) {
    pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === "false" ? false : undefined,
    });
  }
  return pgPool;
}

async function getSqlite(): Promise<BetterSqlite3.Database> {
  if (!sqlite) {
    const { default: Database } = await import("better-sqlite3");
    const dir = path.join(process.cwd(), ".data");
    mkdirSync(dir, { recursive: true });
    sqlite = new Database(path.join(dir, "tripledger.sqlite"));
  }
  return sqlite;
}

async function ensureSecretTable(): Promise<void> {
  if (usesPostgres()) {
    await getPgPool().query(`
      CREATE TABLE IF NOT EXISTS app_runtime_secrets (
        name TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    return;
  }

  const db = await getSqlite();
  db.exec(`
    CREATE TABLE IF NOT EXISTS app_runtime_secrets (
      name TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

async function readSecret(name: string): Promise<string | null> {
  if (usesPostgres()) {
    const result = await getPgPool().query(
      `SELECT value FROM app_runtime_secrets WHERE name = $1`,
      [name],
    );
    return result.rows[0]?.value ?? null;
  }
  const db = await getSqlite();
  const row = db
    .prepare(`SELECT value FROM app_runtime_secrets WHERE name = ?`)
    .get(name) as { value: string } | undefined;
  return row?.value ?? null;
}

async function writeSecret(name: string, value: string): Promise<void> {
  if (usesPostgres()) {
    await getPgPool().query(
      `INSERT INTO app_runtime_secrets (name, value)
       VALUES ($1, $2)
       ON CONFLICT (name) DO NOTHING`,
      [name, value],
    );
    return;
  }
  const db = await getSqlite();
  db.prepare(
    `INSERT OR IGNORE INTO app_runtime_secrets (name, value) VALUES (?, ?)`,
  ).run(name, value);
}

async function getAuthSecret(): Promise<string> {
  const fromEnv = process.env.BETTER_AUTH_SECRET?.trim();
  if (fromEnv) return fromEnv;

  await ensureSecretTable();
  const existing = await readSecret("BETTER_AUTH_SECRET");
  if (existing) return existing;

  const generated = randomBytes(32).toString("base64");
  await writeSecret("BETTER_AUTH_SECRET", generated);
  return (await readSecret("BETTER_AUTH_SECRET")) ?? generated;
}

function trustedOrigins(): string[] {
  const origins = new Set<string>([
    LOCAL_AUTH_URL,
    "http://localhost:3847",
    PUBLISHED_AUTH_URL,
  ]);
  const configured = normalizeAuthUrl(process.env.BETTER_AUTH_URL);
  if (configured) origins.add(configured);
  return [...origins];
}

async function createAuth() {
  const secret = await getAuthSecret();
  const database = usesPostgres() ? getPgPool() : await getSqlite();

  const auth = betterAuth({
    secret,
    baseURL: authBaseUrl(),
    trustedOrigins: trustedOrigins(),
    database,
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    plugins: [nextCookies()],
  });

  const { runMigrations } = await getMigrations(auth.options);
  await runMigrations();
  return auth;
}

export function getAuth() {
  if (!authPromise) {
    authPromise = createAuth().catch((error) => {
      authPromise = null;
      throw error;
    });
  }
  return authPromise;
}

const LOCAL_AUTH_URL = "http://127.0.0.1:3847";
const PUBLISHED_AUTH_URL = "https://tripledger.apps.grok.bot";

export function normalizeAuthUrl(raw: string | undefined | null): string | null {
  if (!raw) return null;

  let value = raw.trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1).trim();
  }
  if (value.toUpperCase().startsWith("BETTER_AUTH_URL=")) {
    value = value.slice("BETTER_AUTH_URL=".length).trim();
  }
  if (!value) return null;

  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) {
    value = `https://${value}`;
  }

  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname) return null;
    const path = url.pathname.replace(/\/$/, "");
    return path ? `${url.origin}${path}` : url.origin;
  } catch {
    return null;
  }
}

export function authBaseUrl(): string {
  return (
    normalizeAuthUrl(process.env.BETTER_AUTH_URL) ??
    (process.env.NODE_ENV === "production" ? PUBLISHED_AUTH_URL : LOCAL_AUTH_URL)
  );
}

/** Better Auth reads BETTER_AUTH_URL when the auth client module loads. */
export function applyNormalizedAuthUrlEnv(): void {
  if (typeof process === "undefined" || !process.env?.BETTER_AUTH_URL) return;
  process.env.BETTER_AUTH_URL = authBaseUrl();
}

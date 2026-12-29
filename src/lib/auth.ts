import { NextResponse } from "next/server";
import { getAuth } from "./better-auth";

export type AppSession = {
  userId: string;
  name: string;
  email: string;
};

export function rejectCrossSite(request: Request): NextResponse | null {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return null;
}

export async function getSession(
  request: Request | Headers,
): Promise<AppSession | null> {
  const auth = await getAuth();
  const headers = request instanceof Headers ? request : request.headers;
  const session = await auth.api.getSession({ headers });
  if (!session?.user?.id) return null;
  return {
    userId: session.user.id,
    name: session.user.name || "",
    email: session.user.email || "",
  };
}

export async function requireSession(
  request: Request,
): Promise<AppSession | NextResponse> {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  return session;
}

export function isUnauthorized(
  result: AppSession | NextResponse,
): result is NextResponse {
  return result instanceof NextResponse;
}

import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionCookie = getSessionCookie(request);
  const isAuthPage = pathname === "/sign-in" || pathname === "/sign-up";
  const isPublicAsset =
    pathname === "/offline" ||
    pathname === "/offline.html" ||
    pathname === "/sw.js" ||
    pathname === "/manifest.webmanifest" ||
    pathname.startsWith("/icons/");

  if (isPublicAsset) {
    return NextResponse.next();
  }

  if (!sessionCookie && !isAuthPage && !pathname.startsWith("/api/auth")) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    }
    const signIn = new URL("/sign-in", request.url);
    signIn.searchParams.set("next", pathname);
    return NextResponse.redirect(signIn);
  }

  if (sessionCookie && isAuthPage) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/settings",
    "/sign-in",
    "/sign-up",
    "/offline",
    "/offline.html",
    "/sw.js",
    "/manifest.webmanifest",
    "/icons/:path*",
    "/api/:path*",
  ],
};

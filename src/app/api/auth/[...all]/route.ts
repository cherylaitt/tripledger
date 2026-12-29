import { rejectCrossSite } from "@/lib/auth";
import { getAuth } from "@/lib/better-auth";
import { toNextJsHandler } from "better-auth/next-js";

async function handler(request: Request) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
  }
  const auth = await getAuth();
  return auth.handler(request);
}

const nextHandler = toNextJsHandler(handler);

export const GET = nextHandler.GET;
export const POST = nextHandler.POST;
export const PATCH = nextHandler.PATCH;
export const PUT = nextHandler.PUT;
export const DELETE = nextHandler.DELETE;

import { NextResponse } from "next/server";
import { readSessionCookie } from "@/lib/auth/session";
import { OnboardingError } from "@/lib/onboarding-quiz/service";
import type { SessionUser } from "@/types/auth";

export function noStore(body: unknown, init?: ResponseInit) {
  return NextResponse.json(body, {
    ...init,
    headers: { "Cache-Control": "no-store, max-age=0", ...(init?.headers ?? {}) }
  });
}

export function requireQuizSession(request: Request): SessionUser {
  const session = readSessionCookie(request.headers.get("cookie"));
  if (!session) throw new OnboardingError("Unauthorized", 401);
  if (session.accessLevel === "partner") throw new OnboardingError("Forbidden", 403);
  return session;
}

export function errorResponse(error: unknown) {
  if (error instanceof OnboardingError) return noStore({ error: error.message }, { status: error.status });
  const message = error instanceof Error ? error.message : "Ошибка онбординга";
  console.error("Onboarding API error", error);
  return noStore({ error: message }, { status: 500 });
}

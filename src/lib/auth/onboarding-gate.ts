/**
 * Quiz onboarding gate. Edge-safe (used by middleware): no node imports.
 * A new self-registered manager (session.ob === 1) sees only /start until a ROP approves the final test.
 */
import type { AppUser, SessionUser } from "@/types/auth";

export const ONBOARDING_QUIZ_PATH = "/start";
export const ONBOARDING_REVIEW_PATH = "/start/review";
export const ONBOARDING_API_PREFIX = "/api/onboarding";
export const ONBOARDING_REVIEW_API_PREFIX = "/api/onboarding/review";

type GateUser = Pick<AppUser, "accessLevel"> & Partial<Pick<AppUser, "onboardingRequired" | "onboardingPassedAt">>;

export function userNeedsOnboarding(user: GateUser | null | undefined): boolean {
  if (!user) return false;
  return user.accessLevel === "mop" && user.onboardingRequired === true && !user.onboardingPassedAt;
}

export function sessionNeedsOnboarding(session: Pick<SessionUser, "accessLevel" | "ob"> | null | undefined): boolean {
  return Boolean(session && session.accessLevel === "mop" && session.ob === 1);
}

export function toSessionUserWithGate(
  user: Pick<AppUser, "id" | "login" | "name" | "accessLevel"> & Partial<Pick<AppUser, "onboardingRequired" | "onboardingPassedAt">>
): SessionUser {
  return {
    id: user.id,
    login: user.login,
    name: user.name,
    accessLevel: user.accessLevel,
    ...(userNeedsOnboarding(user) ? { ob: 1 as const } : {})
  };
}

function matches(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/** Pages a gated manager may open (public pages are handled before this check). */
export function isOnboardingAllowedPage(pathname: string): boolean {
  if (matches(pathname, ONBOARDING_REVIEW_PATH)) return false;
  return matches(pathname, ONBOARDING_QUIZ_PATH);
}

/** APIs a gated manager may call. */
export function isOnboardingAllowedApi(pathname: string): boolean {
  if (matches(pathname, ONBOARDING_REVIEW_API_PREFIX)) return false;
  return matches(pathname, ONBOARDING_API_PREFIX) || matches(pathname, "/api/auth");
}

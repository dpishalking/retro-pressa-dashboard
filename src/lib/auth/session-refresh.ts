import { findUserById } from "@/lib/auth/store";
import { buildSessionCookie, createSessionToken } from "@/lib/auth/session";
import { sessionIsStale, toSessionUserWithGate } from "@/lib/auth/onboarding-gate";
import type { AppUser, SessionUser } from "@/types/auth";

/**
 * Node-only (reads users.json). The session cookie is a snapshot taken at login, so a role change
 * made in the admin panel (e.g. manager → ROP) only reaches the cookie on the next login.
 * This compares the cookie with the stored user and, if they differ, returns a fresh session
 * plus a Set-Cookie value so the next request already uses the stored role and quiz flag.
 */
export async function refreshSessionFromStore(
  session: SessionUser
): Promise<{ session: SessionUser; user: AppUser | null; setCookie: string | null }> {
  const user = await findUserById(session.id).catch(() => null);
  if (!user) return { session, user: null, setCookie: null };
  if (!sessionIsStale(session, user)) return { session, user, setCookie: null };
  const fresh = toSessionUserWithGate(user);
  return { session: fresh, user, setCookie: buildSessionCookie(createSessionToken(fresh)) };
}

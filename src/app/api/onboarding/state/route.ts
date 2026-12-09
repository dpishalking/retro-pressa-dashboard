import { findUserById } from "@/lib/auth/store";
import { buildSessionCookie, createSessionToken } from "@/lib/auth/session";
import { sessionIsStale, toSessionUserWithGate, userNeedsOnboarding } from "@/lib/auth/onboarding-gate";
import { getProgress } from "@/lib/onboarding-quiz/service";
import { errorResponse, noStore, requireQuizSession } from "../_shared";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const session = requireQuizSession(request);
    const user = await findUserById(session.id);
    const gated = userNeedsOnboarding(user);
    const { view } = await getProgress(session);
    const unlocked = Boolean(user?.onboardingRequired && user.onboardingPassedAt);
    const response = noStore({
      user: {
        id: session.id,
        name: user?.name ?? session.name,
        // Stored role, not the login-time cookie snapshot (a promoted manager is a ROP right away).
        accessLevel: user?.accessLevel ?? session.accessLevel
      },
      gated,
      unlocked,
      progress: view
    });
    // ROP approved, or the role changed (manager → ROP), while the user was logged in:
    // rewrite the cookie from the stored user so the next request uses the current role and gate.
    if (user && sessionIsStale(session, user)) {
      response.headers.set("Set-Cookie", buildSessionCookie(createSessionToken(toSessionUserWithGate(user))));
    }
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}

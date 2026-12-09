import { findUserById } from "@/lib/auth/store";
import { buildSessionCookie, createSessionToken } from "@/lib/auth/session";
import { toSessionUserWithGate, userNeedsOnboarding } from "@/lib/auth/onboarding-gate";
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
      user: { id: session.id, name: session.name, accessLevel: session.accessLevel },
      gated,
      unlocked,
      progress: view
    });
    // ROP approved while the manager was logged in: drop the gate from the cookie right away.
    if (user && session.ob === 1 && !gated) {
      response.headers.set("Set-Cookie", buildSessionCookie(createSessionToken(toSessionUserWithGate(user))));
    }
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}

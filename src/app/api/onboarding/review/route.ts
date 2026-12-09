import { decideReview, listForReview, OnboardingError } from "@/lib/onboarding-quiz/service";
import { errorResponse, noStore, requireQuizSession } from "../_shared";

export const dynamic = "force-dynamic";

function requireReviewer(request: Request) {
  const session = requireQuizSession(request);
  if (session.accessLevel !== "admin" && session.accessLevel !== "rop") {
    throw new OnboardingError("Проверка доступна РОПу и администратору", 403);
  }
  return session;
}

export async function GET(request: Request) {
  try {
    requireReviewer(request);
    return noStore({ rows: await listForReview() });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = requireReviewer(request);
    const body = (await request.json().catch(() => ({}))) as {
      userId?: string;
      decision?: "approve" | "return";
      comment?: string;
    };
    if (!body.userId || (body.decision !== "approve" && body.decision !== "return")) {
      return noStore({ error: "userId и decision (approve|return) обязательны" }, { status: 400 });
    }
    if (body.decision === "return" && !body.comment?.trim()) {
      return noStore({ error: "Напишите, что доработать" }, { status: 400 });
    }
    return noStore(await decideReview(session, body.userId, body.decision, body.comment));
  } catch (error) {
    return errorResponse(error);
  }
}

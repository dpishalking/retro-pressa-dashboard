import { submitStep } from "@/lib/onboarding-quiz/service";
import type { OnbAnswerInput } from "@/lib/onboarding-quiz/types";
import { errorResponse, noStore, requireQuizSession } from "../_shared";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const session = requireQuizSession(request);
    const body = (await request.json().catch(() => ({}))) as {
      levelId?: string;
      stepId?: string;
      answers?: OnbAnswerInput[];
    };
    if (!body.levelId || !body.stepId) return noStore({ error: "levelId и stepId обязательны" }, { status: 400 });
    return noStore(await submitStep(session, body.levelId, body.stepId, body.answers ?? []));
  } catch (error) {
    return errorResponse(error);
  }
}

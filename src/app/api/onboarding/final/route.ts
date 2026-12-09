import { startFinal, submitFinal } from "@/lib/onboarding-quiz/service";
import type { OnbAnswerInput } from "@/lib/onboarding-quiz/types";
import { errorResponse, noStore, requireQuizSession } from "../_shared";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const session = requireQuizSession(request);
    const body = (await request.json().catch(() => ({}))) as {
      action?: "start" | "submit";
      examId?: string;
      answers?: OnbAnswerInput[];
    };
    if (body.action === "start") return noStore(await startFinal(session));
    if (body.action === "submit" && body.examId) {
      return noStore(await submitFinal(session, body.examId, body.answers ?? []));
    }
    return noStore({ error: "action должен быть start или submit" }, { status: 400 });
  } catch (error) {
    return errorResponse(error);
  }
}

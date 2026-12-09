import { getLevelView } from "@/lib/onboarding-quiz/service";
import { errorResponse, noStore, requireQuizSession } from "../_shared";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const session = requireQuizSession(request);
    const id = new URL(request.url).searchParams.get("id") ?? "";
    return noStore(await getLevelView(session, id));
  } catch (error) {
    return errorResponse(error);
  }
}

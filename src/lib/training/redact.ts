import type { SessionUser } from "@/types/auth";
import type { QuizQuestion } from "@/types/training";

/** Only admins/ROPs (catalog editors and reviewers) may see answer keys. */
export function canSeeAnswerKeys(session: Pick<SessionUser, "accessLevel"> | null | undefined): boolean {
  return session?.accessLevel === "admin" || session?.accessLevel === "rop";
}

/** Drop `isCorrect` from every answer. Grading stays on the server (/api/training/quiz). */
export function redactQuestions<T extends { questions: QuizQuestion[] }>(item: T): T {
  return {
    ...item,
    questions: item.questions.map((question) => ({
      ...question,
      answers: question.answers.map(({ id, text }) => ({ id, text }) as QuizQuestion["answers"][number])
    }))
  };
}

export function redactForSession<T extends { questions: QuizQuestion[] }>(
  item: T,
  session: Pick<SessionUser, "accessLevel"> | null | undefined
): T {
  return canSeeAnswerKeys(session) ? item : redactQuestions(item);
}

import { findUserById, listPublicUsers, markOnboardingPassed } from "@/lib/auth/store";
import { notifyAlertChats } from "@/lib/auth/registration-alert";
import { generateId } from "@/lib/training/id";
import { listProducts } from "@/lib/training/store";
import { listTrackModules } from "@/lib/training/track-modules";
import { ONB_FINAL_PASS_PERCENT } from "@/lib/onboarding-quiz/constants";
import { correctAnswerIds, gradeSet, stepPassed, toPublicQuestion } from "@/lib/onboarding-quiz/grading";
import { buildOnboardingPath } from "@/lib/onboarding-quiz/path";
import { readingLayoutFor } from "@/lib/onboarding-quiz/reading";
import {
  buildProgressView,
  canOpenLevel,
  canSubmitStep,
  finalStatus,
  isStepPassed,
  pickFinalQuestionIds,
  stepKey
} from "@/lib/onboarding-quiz/progress";
import { getOnboardingState, listOnboardingStates, updateOnboardingState } from "@/lib/onboarding-quiz/store";
import type { OnbAnswerInput, OnbPath, OnbQuestion, OnboardingState } from "@/lib/onboarding-quiz/types";
import type { SessionUser } from "@/types/auth";

export class OnboardingError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

export async function loadOnboardingPath(): Promise<OnbPath> {
  const [products, crmModules] = await Promise.all([listProducts(), listTrackModules("crm")]);
  return buildOnboardingPath(products, crmModules);
}

function questionsFor(path: OnbPath, ids: string[]): OnbQuestion[] {
  return ids.map((id) => path.questions.get(id)).filter((question): question is OnbQuestion => Boolean(question));
}

export async function getProgress(user: Pick<SessionUser, "id" | "name">) {
  const [path, state] = await Promise.all([loadOnboardingPath(), getOnboardingState(user.id, user.name)]);
  return { path, state, view: buildProgressView(path, state) };
}

export async function getLevelView(user: Pick<SessionUser, "id" | "name">, levelId: string) {
  const { path, state, view } = await getProgress(user);
  const level = path.levels.find((item) => item.id === levelId);
  if (!level) throw new OnboardingError("Уровень не найден", 404);
  if (!canOpenLevel(path, state, levelId)) throw new OnboardingError("Этот уровень откроется после предыдущего", 403);
  const index = path.levels.indexOf(level);
  return {
    progress: view,
    level: {
      id: level.id,
      kind: level.kind,
      chapter: level.chapter,
      title: level.title,
      subtitle: level.subtitle,
      coverImage: level.coverImage,
      index,
      total: path.levels.length,
      steps: level.steps.map((step) => {
        const passed = isStepPassed(state, level.id, step.id);
        return {
          id: step.id,
          title: step.title,
          emoji: step.emoji,
          blocks: step.blocks,
          // Pretty reading layout when the product has one for exactly this text; otherwise the client renders `blocks`.
          reading: level.kind === "product" ? readingLayoutFor(level.sourceId, step.id, step.blocks) : undefined,
          media: step.media,
          passed,
          open: canSubmitStep(path, state, level.id, step.id),
          questions: questionsFor(path, step.questionIds).map((question) => toPublicQuestion(question, user.id)),
          // After a step is passed the manager may review the right answers.
          correct: passed
            ? Object.fromEntries(questionsFor(path, step.questionIds).map((question) => [question.id, correctAnswerIds(question)]))
            : undefined
        };
      })
    }
  };
}

export async function submitStep(
  user: Pick<SessionUser, "id" | "name">,
  levelId: string,
  stepId: string,
  answers: OnbAnswerInput[]
) {
  const path = await loadOnboardingPath();
  const level = path.levels.find((item) => item.id === levelId);
  const step = level?.steps.find((item) => item.id === stepId);
  if (!level || !step) throw new OnboardingError("Шаг не найден", 404);
  const questions = questionsFor(path, step.questionIds);
  const { graded, correct, total, scorePercent } = gradeSet(questions, Array.isArray(answers) ? answers : []);
  const passed = stepPassed(correct, total);

  const { state } = await updateOnboardingState(user.id, user.name, (current) => {
    if (!canSubmitStep(path, current, levelId, stepId)) {
      throw new OnboardingError("Сначала пройдите предыдущие шаги", 403);
    }
    const key = stepKey(levelId, stepId);
    const record = current.steps[key] ?? { attempts: 0, lastScore: 0 };
    record.attempts += 1;
    record.lastScore = scorePercent;
    if (passed && !record.passedAt) record.passedAt = new Date().toISOString();
    current.steps[key] = record;
  });

  const view = buildProgressView(path, state);
  const levelSummary = view.levels.find((item) => item.id === levelId);
  const nextLevel = view.levels.find((item) => item.status === "current");
  return {
    passed,
    correct,
    total,
    results: graded.map((answer) => ({ questionId: answer.questionId, isCorrect: answer.isCorrect })),
    // Right answers are revealed only once the step is passed, so retries stay honest.
    correctAnswers: passed
      ? Object.fromEntries(questions.map((question) => [question.id, correctAnswerIds(question)]))
      : undefined,
    levelCompleted: levelSummary?.status === "done",
    nextLevelId: nextLevel?.id ?? null,
    progress: view
  };
}

export async function startFinal(user: Pick<SessionUser, "id" | "name">) {
  const path = await loadOnboardingPath();
  const { state } = await updateOnboardingState(user.id, user.name, (current) => {
    const status = finalStatus(path, current);
    if (status === "locked") throw new OnboardingError("Финал откроется, когда пройдены все уровни", 403);
    if (status === "awaiting_review" || status === "approved") {
      throw new OnboardingError("Финальный тест уже сдан", 409);
    }
    const existing = current.final.current;
    if (existing && existing.questionIds.every((id) => path.questions.has(id))) return;
    current.final.current = {
      examId: generateId("exam"),
      questionIds: pickFinalQuestionIds(path),
      startedAt: new Date().toISOString()
    };
  });
  const exam = state.final.current!;
  return {
    examId: exam.examId,
    passPercent: ONB_FINAL_PASS_PERCENT,
    questions: questionsFor(path, exam.questionIds).map((question) => toPublicQuestion(question, `${user.id}:${exam.examId}`))
  };
}

export async function submitFinal(user: Pick<SessionUser, "id" | "name">, examId: string, answers: OnbAnswerInput[]) {
  const path = await loadOnboardingPath();
  const { state, result } = await updateOnboardingState(user.id, user.name, (current) => {
    const exam = current.final.current;
    if (!exam || exam.examId !== examId) throw new OnboardingError("Тест устарел, откройте его заново", 409);
    // The path changed (e.g. products removed from the quiz) while this exam was open.
    if (!exam.questionIds.every((id) => path.questions.has(id))) {
      current.final.current = undefined;
      throw new OnboardingError("Список вопросов обновился, откройте тест заново", 409);
    }
    const questions = questionsFor(path, exam.questionIds);
    const { graded, correct, total, scorePercent } = gradeSet(questions, Array.isArray(answers) ? answers : []);
    const passed = scorePercent >= ONB_FINAL_PASS_PERCENT;
    const attempt = {
      id: generateId("final"),
      at: new Date().toISOString(),
      questionIds: exam.questionIds,
      answers: graded,
      correct,
      total,
      scorePercent,
      passed
    };
    current.final.attempts.unshift(attempt);
    current.final.current = undefined;
    if (passed) {
      current.final.review = { attemptId: attempt.id, submittedAt: attempt.at, status: "pending" };
    }
    return attempt;
  });
  return {
    passed: result.passed,
    scorePercent: result.scorePercent,
    correct: result.correct,
    total: result.total,
    passPercent: ONB_FINAL_PASS_PERCENT,
    // Only which ones were wrong, not the keys: the test can be retaken.
    wrongQuestionIds: result.answers.filter((answer) => !answer.isCorrect).map((answer) => answer.questionId),
    progress: buildProgressView(path, state)
  };
}

function describeAttempt(path: OnbPath, state: OnboardingState, attemptId?: string) {
  const attempt = state.final.attempts.find((item) => item.id === attemptId) ?? state.final.attempts[0];
  if (!attempt) return null;
  return {
    id: attempt.id,
    at: attempt.at,
    scorePercent: attempt.scorePercent,
    correct: attempt.correct,
    total: attempt.total,
    answers: attempt.answers.map((answer) => {
      const question = path.questions.get(answer.questionId);
      const level = path.levels.find((item) => item.id === question?.levelId);
      return {
        questionId: answer.questionId,
        levelTitle: level?.title ?? "",
        text: question?.text ?? "Вопрос удалён из каталога",
        selected: (question?.answers ?? []).filter((item) => answer.selectedAnswerIds.includes(item.id)).map((item) => item.text),
        correct: (question?.answers ?? []).filter((item) => item.isCorrect).map((item) => item.text),
        isCorrect: answer.isCorrect
      };
    })
  };
}

/** ROP/admin: everyone in the quiz, pending reviews first. */
export async function listForReview() {
  const [path, states, users] = await Promise.all([loadOnboardingPath(), listOnboardingStates(), listPublicUsers()]);
  // Only managers go through the quiz; a user promoted to ROP/admin is not listed for review.
  const gated = users.filter((user) => user.onboardingRequired && user.accessLevel === "mop");
  const byUser = new Map(states.map((state) => [state.userId, state]));
  const rows = gated.map((user) => {
    const state = byUser.get(user.id);
    const view = state ? buildProgressView(path, state) : null;
    return {
      userId: user.id,
      name: user.name,
      login: user.login,
      createdAt: user.createdAt,
      onboardingPassedAt: user.onboardingPassedAt ?? null,
      percent: view?.percent ?? 0,
      levelsDone: view?.levels.filter((level) => level.status === "done").length ?? 0,
      levelsTotal: path.levels.length,
      finalStatus: user.onboardingPassedAt ? ("approved" as const) : view?.final.status ?? ("locked" as const),
      review: state?.final.review ?? null,
      attempt: state && state.final.review ? describeAttempt(path, state, state.final.review.attemptId) : null
    };
  });
  const order = { awaiting_review: 0, returned: 1, failed: 2, ready: 3, locked: 4, approved: 5 } as const;
  rows.sort((a, b) => order[a.finalStatus] - order[b.finalStatus] || b.createdAt.localeCompare(a.createdAt));
  return rows;
}

export async function decideReview(
  reviewer: Pick<SessionUser, "id" | "name" | "accessLevel">,
  userId: string,
  decision: "approve" | "return",
  comment?: string
) {
  if (reviewer.accessLevel !== "admin" && reviewer.accessLevel !== "rop") {
    throw new OnboardingError("Проверка доступна РОПу и администратору", 403);
  }
  const user = await findUserById(userId);
  if (!user) throw new OnboardingError("Пользователь не найден", 404);
  const now = new Date().toISOString();
  const cleanComment = (comment ?? "").trim().slice(0, 1000) || undefined;

  const { state } = await updateOnboardingState(user.id, user.name, (current) => {
    const review = current.final.review;
    if (!review || review.status !== "pending") throw new OnboardingError("Нет теста, который ждёт проверки", 409);
    review.status = decision === "approve" ? "approved" : "returned";
    review.decidedAt = now;
    review.decidedBy = { id: reviewer.id, name: reviewer.name };
    review.comment = cleanComment;
    if (decision === "approve") current.approvedAt = now;
  });

  if (decision === "approve") {
    await markOnboardingPassed(user.id, now);
    const last = state.final.attempts[0];
    void notifyAlertChats(
      [
        "Онбординг пройден ✅",
        "",
        user.name,
        `Логин: ${user.login}`,
        last ? `Финальный тест: ${last.scorePercent}% (${last.correct}/${last.total})` : "",
        `Подтвердил(а): ${reviewer.name}`
      ]
        .filter(Boolean)
        .join("\n")
    );
  }
  return { ok: true, status: state.final.review?.status };
}

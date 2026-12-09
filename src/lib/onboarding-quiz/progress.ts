import {
  ONB_FINAL_MAX_QUESTIONS,
  ONB_FINAL_MIN_QUESTIONS,
  ONB_FINAL_PASS_PERCENT,
  ONB_XP_PER_LEVEL,
  ONB_XP_PER_STEP
} from "@/lib/onboarding-quiz/constants";
import { shuffle } from "@/lib/onboarding-quiz/grading";
import type {
  OnbFinalStatus,
  OnbLevel,
  OnbPath,
  OnbProgressView,
  OnboardingState
} from "@/lib/onboarding-quiz/types";

export function stepKey(levelId: string, stepId: string) {
  return `${levelId}::${stepId}`;
}

export function createEmptyState(userId: string, userName: string, now = new Date().toISOString()): OnboardingState {
  return { version: 1, userId, userName, startedAt: now, updatedAt: now, steps: {}, final: { attempts: [] } };
}

export function isStepPassed(state: OnboardingState, levelId: string, stepId: string) {
  return Boolean(state.steps[stepKey(levelId, stepId)]?.passedAt);
}

export function isLevelDone(state: OnboardingState, level: OnbLevel) {
  return level.steps.every((step) => isStepPassed(state, level.id, step.id));
}

/** Index of the first level that is not done; levels.length when everything is done. */
export function currentLevelIndex(path: Pick<OnbPath, "levels">, state: OnboardingState) {
  const index = path.levels.findIndex((level) => !isLevelDone(state, level));
  return index === -1 ? path.levels.length : index;
}

export function canOpenLevel(path: Pick<OnbPath, "levels">, state: OnboardingState, levelId: string) {
  const index = path.levels.findIndex((level) => level.id === levelId);
  if (index < 0) return false;
  return index <= currentLevelIndex(path, state);
}

/** A step can be answered when its level is open and all earlier steps of the level are passed. */
export function canSubmitStep(path: Pick<OnbPath, "levels">, state: OnboardingState, levelId: string, stepId: string) {
  if (!canOpenLevel(path, state, levelId)) return false;
  const level = path.levels.find((item) => item.id === levelId);
  if (!level) return false;
  const stepIndex = level.steps.findIndex((step) => step.id === stepId);
  if (stepIndex < 0) return false;
  return level.steps.slice(0, stepIndex).every((step) => isStepPassed(state, level.id, step.id));
}

export function finalStatus(path: Pick<OnbPath, "levels">, state: OnboardingState): OnbFinalStatus {
  if (state.approvedAt || state.final.review?.status === "approved") return "approved";
  if (state.final.review?.status === "pending") return "awaiting_review";
  const allDone = currentLevelIndex(path, state) >= path.levels.length;
  if (!allDone) return "locked";
  if (state.final.review?.status === "returned") return "returned";
  const last = state.final.attempts[0];
  if (last && !last.passed) return "failed";
  return "ready";
}

export function finalQuestionCount(path: Pick<OnbPath, "levels" | "questions">) {
  const pool = path.questions.size;
  const wanted = Math.min(ONB_FINAL_MAX_QUESTIONS, Math.max(ONB_FINAL_MIN_QUESTIONS, path.levels.length + 3));
  return Math.min(pool, wanted);
}

/** One random question from every level, then random extras, 20–25 in total, shuffled. */
export function pickFinalQuestionIds(path: Pick<OnbPath, "levels" | "questions">, random: () => number = Math.random) {
  const target = finalQuestionCount(path);
  const byLevel = new Map<string, string[]>();
  for (const question of path.questions.values()) {
    const list = byLevel.get(question.levelId) ?? [];
    list.push(question.id);
    byLevel.set(question.levelId, list);
  }
  const picked = new Set<string>();
  for (const level of shuffle(path.levels, random)) {
    if (picked.size >= target) break;
    const options = byLevel.get(level.id) ?? [];
    if (!options.length) continue;
    picked.add(options[Math.floor(random() * options.length)]);
  }
  const rest = shuffle(
    [...path.questions.keys()].filter((id) => !picked.has(id)),
    random
  );
  for (const id of rest) {
    if (picked.size >= target) break;
    picked.add(id);
  }
  return shuffle([...picked], random);
}

export function buildProgressView(path: OnbPath, state: OnboardingState): OnbProgressView {
  const currentIndex = currentLevelIndex(path, state);
  let doneSteps = 0;
  let totalSteps = 0;
  let xp = 0;
  const levels = path.levels.map((level, index) => {
    const stepsDone = level.steps.filter((step) => isStepPassed(state, level.id, step.id)).length;
    doneSteps += stepsDone;
    totalSteps += level.steps.length;
    xp += stepsDone * ONB_XP_PER_STEP;
    const done = stepsDone === level.steps.length;
    if (done) xp += ONB_XP_PER_LEVEL;
    const status: "done" | "current" | "locked" = done ? "done" : index === currentIndex ? "current" : "locked";
    const nextStep = level.steps.find((step) => !isStepPassed(state, level.id, step.id));
    return {
      id: level.id,
      kind: level.kind,
      chapter: level.chapter,
      title: level.title,
      subtitle: level.subtitle,
      coverImage: level.coverImage,
      status,
      stepsTotal: level.steps.length,
      stepsDone,
      currentStepId: nextStep?.id ?? null
    };
  });
  const status = finalStatus(path, state);
  const last = state.final.attempts[0];
  return {
    levels,
    totalSteps,
    doneSteps,
    percent: totalSteps ? Math.round((doneSteps / totalSteps) * 100) : 0,
    xp,
    allLevelsDone: currentIndex >= path.levels.length,
    currentLevelId: path.levels[currentIndex]?.id ?? null,
    final: {
      status,
      lastScore: last?.scorePercent,
      passPercent: ONB_FINAL_PASS_PERCENT,
      questionCount: finalQuestionCount(path),
      reviewComment: state.final.review?.status === "returned" ? state.final.review.comment : undefined,
      attempts: state.final.attempts.length
    }
  };
}

import { ONB_STEP_PASS_RATIO } from "@/lib/onboarding-quiz/constants";
import type { OnbAnswerInput, OnbGradedAnswer, OnbPublicQuestion, OnbQuestion } from "@/lib/onboarding-quiz/types";

/** Small deterministic PRNG so answer order is stable per user+question but not "always first". */
export function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let index = 0; index < seed.length; index += 1) {
    h = Math.imul(h ^ seed.charCodeAt(index), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

/** Strip answer keys. This is the only shape that leaves the server. */
export function toPublicQuestion(question: OnbQuestion, seed?: string): OnbPublicQuestion {
  const answers = question.answers.map((answer) => ({ id: answer.id, text: answer.text }));
  return {
    id: question.id,
    text: question.text,
    type: question.type === "multiple" ? "multiple" : "single",
    answers: seed ? shuffle(answers, seededRandom(`${seed}:${question.id}`)) : answers
  };
}

export function gradeAnswer(question: OnbQuestion, input: OnbAnswerInput | undefined): OnbGradedAnswer {
  const validIds = new Set(question.answers.map((answer) => answer.id));
  const selected = [...new Set((input?.selectedAnswerIds ?? []).filter((id) => typeof id === "string" && validIds.has(id)))];
  const correct = question.answers.filter((answer) => answer.isCorrect).map((answer) => answer.id);
  let isCorrect: boolean;
  if (question.type === "multiple") {
    isCorrect = selected.length === correct.length && correct.every((id) => selected.includes(id));
  } else {
    isCorrect = selected.length === 1 && correct.length >= 1 && correct.includes(selected[0]);
  }
  return { questionId: question.id, selectedAnswerIds: selected, isCorrect };
}

export function gradeSet(questions: OnbQuestion[], answers: OnbAnswerInput[]) {
  const byId = new Map(answers.map((answer) => [answer.questionId, answer]));
  const graded = questions.map((question) => gradeAnswer(question, byId.get(question.id)));
  const correct = graded.filter((answer) => answer.isCorrect).length;
  const total = questions.length;
  const scorePercent = total ? Math.round((correct / total) * 100) : 100;
  return { graded, correct, total, scorePercent };
}

export function stepPassed(correct: number, total: number) {
  if (total === 0) return true;
  return correct >= Math.ceil(total * ONB_STEP_PASS_RATIO - 1e-9);
}

export function correctAnswerIds(question: OnbQuestion) {
  return question.answers.filter((answer) => answer.isCorrect).map((answer) => answer.id);
}

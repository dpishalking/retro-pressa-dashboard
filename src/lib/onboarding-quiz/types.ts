import type { QuizQuestion } from "@/types/training";

export type OnbChapter = "products" | "crm";

export type OnbMedia = {
  kind: "video" | "image";
  url: string;
  title: string;
};

export type OnbBlock = {
  heading?: string;
  text: string;
};

/** Server-side step: question ids point into OnbPath.questions (with keys). */
export type OnbStep = {
  id: string;
  title: string;
  emoji: string;
  blocks: OnbBlock[];
  media: OnbMedia[];
  questionIds: string[];
};

export type OnbLevel = {
  id: string;
  kind: "product" | "crm";
  chapter: OnbChapter;
  sourceId: string;
  title: string;
  subtitle: string;
  coverImage?: string;
  steps: OnbStep[];
};

export type OnbQuestion = QuizQuestion & {
  /** Globally unique id: `${levelId}/${originalQuestionId}` */
  id: string;
  levelId: string;
  originalId: string;
};

export type OnbPath = {
  levels: OnbLevel[];
  questions: Map<string, OnbQuestion>;
};

/** What the browser may see: never isCorrect. */
export type OnbPublicQuestion = {
  id: string;
  text: string;
  type: "single" | "multiple";
  answers: { id: string; text: string }[];
};

export type OnbAnswerInput = {
  questionId: string;
  selectedAnswerIds?: string[];
};

export type OnbGradedAnswer = {
  questionId: string;
  selectedAnswerIds: string[];
  isCorrect: boolean;
};

export type OnbStepRecord = {
  passedAt?: string;
  attempts: number;
  lastScore: number;
};

export type OnbFinalAttempt = {
  id: string;
  at: string;
  questionIds: string[];
  answers: OnbGradedAnswer[];
  correct: number;
  total: number;
  scorePercent: number;
  passed: boolean;
};

export type OnbReview = {
  attemptId: string;
  submittedAt: string;
  status: "pending" | "approved" | "returned";
  decidedAt?: string;
  decidedBy?: { id: string; name: string };
  comment?: string;
};

export type OnboardingState = {
  version: 1;
  userId: string;
  userName: string;
  startedAt: string;
  updatedAt: string;
  steps: Record<string, OnbStepRecord>;
  final: {
    current?: { examId: string; questionIds: string[]; startedAt: string };
    attempts: OnbFinalAttempt[];
    review?: OnbReview;
  };
  approvedAt?: string;
};

export type OnbFinalStatus = "locked" | "ready" | "failed" | "awaiting_review" | "returned" | "approved";

export type OnbLevelSummary = {
  id: string;
  kind: OnbLevel["kind"];
  chapter: OnbChapter;
  title: string;
  subtitle: string;
  coverImage?: string;
  status: "done" | "current" | "locked";
  stepsTotal: number;
  stepsDone: number;
  currentStepId: string | null;
};

export type OnbProgressView = {
  levels: OnbLevelSummary[];
  totalSteps: number;
  doneSteps: number;
  percent: number;
  xp: number;
  allLevelsDone: boolean;
  currentLevelId: string | null;
  final: {
    status: OnbFinalStatus;
    lastScore?: number;
    passPercent: number;
    questionCount: number;
    reviewComment?: string;
    attempts: number;
  };
};

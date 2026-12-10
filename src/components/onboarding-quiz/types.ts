export type { OnbProgressView, OnbPublicQuestion, OnbLevelSummary } from "@/lib/onboarding-quiz/types";
import type { ReadingBlock } from "@/lib/onboarding-quiz/reading-types";
import type { OnbBlock, OnbMedia, OnbProgressView, OnbPublicQuestion } from "@/lib/onboarding-quiz/types";

export type StateResponse = {
  user: { id: string; name: string; accessLevel: string };
  gated: boolean;
  unlocked: boolean;
  progress: OnbProgressView;
};

export type LevelStep = {
  id: string;
  title: string;
  emoji: string;
  blocks: OnbBlock[];
  /** Structured, emoji-headed layout of `blocks` (only when it matches the current text). */
  reading?: ReadingBlock[];
  media: OnbMedia[];
  passed: boolean;
  open: boolean;
  questions: OnbPublicQuestion[];
  correct?: Record<string, string[]>;
};

export type LevelResponse = {
  progress: OnbProgressView;
  level: {
    id: string;
    kind: "product" | "crm";
    chapter: "products" | "crm";
    title: string;
    subtitle: string;
    coverImage?: string;
    index: number;
    total: number;
    steps: LevelStep[];
  };
};

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || "Что-то пошло не так, попробуйте ещё раз");
  return data;
}

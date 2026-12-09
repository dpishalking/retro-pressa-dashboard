import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { withKeyLock, writeFileAtomic } from "@/lib/fs-safe";
import { createEmptyState } from "@/lib/onboarding-quiz/progress";
import type { OnboardingState } from "@/lib/onboarding-quiz/types";

function onboardingDir() {
  const base = process.env.TRAINING_DATA_DIR?.trim()
    ? path.resolve(process.env.TRAINING_DATA_DIR.trim())
    : path.join(process.cwd(), "data", "training");
  return path.join(base, "onboarding");
}

function safeUserId(userId: string) {
  if (!/^[\w.-]+$/.test(userId)) throw new Error("Некорректный id пользователя");
  return userId;
}

function statePath(userId: string) {
  return path.join(onboardingDir(), `${safeUserId(userId)}.json`);
}

function normalize(raw: Partial<OnboardingState>, userId: string, userName: string): OnboardingState {
  const empty = createEmptyState(userId, userName);
  return {
    ...empty,
    ...raw,
    version: 1,
    userId,
    userName: raw.userName || userName,
    steps: raw.steps && typeof raw.steps === "object" ? raw.steps : {},
    final: {
      ...(raw.final ?? {}),
      attempts: Array.isArray(raw.final?.attempts) ? raw.final.attempts : []
    }
  };
}

export async function readOnboardingState(userId: string, userName = userId): Promise<OnboardingState | null> {
  try {
    const raw = await readFile(statePath(userId), "utf8");
    return normalize(JSON.parse(raw) as Partial<OnboardingState>, userId, userName);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("ENOENT")) return null;
    throw new Error(`Не удалось прочитать прогресс онбординга: ${message}`);
  }
}

export async function getOnboardingState(userId: string, userName = userId): Promise<OnboardingState> {
  return (await readOnboardingState(userId, userName)) ?? createEmptyState(userId, userName);
}

/** Read-modify-write under a per-user lock, written atomically. */
export function updateOnboardingState<T>(
  userId: string,
  userName: string,
  mutate: (state: OnboardingState) => T | Promise<T>
): Promise<{ state: OnboardingState; result: T }> {
  return withKeyLock(`onboarding:${userId}`, async () => {
    const state = await getOnboardingState(userId, userName);
    const result = await mutate(state);
    state.updatedAt = new Date().toISOString();
    await writeFileAtomic(statePath(userId), `${JSON.stringify(state, null, 2)}\n`);
    return { state, result };
  });
}

export async function listOnboardingStates(): Promise<OnboardingState[]> {
  let files: string[] = [];
  try {
    files = await readdir(onboardingDir());
  } catch {
    return [];
  }
  const states = await Promise.all(
    files
      .filter((file) => file.endsWith(".json"))
      .map((file) => readOnboardingState(file.replace(/\.json$/, "")).catch(() => null))
  );
  return states.filter((state): state is OnboardingState => Boolean(state));
}

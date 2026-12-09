import bundledConfig from "../../../data/onboarding/path.json";

export type OnboardingPathConfig = {
  /** Product ids (data/training/products.json) in the order they appear in the quiz. */
  productIds: string[];
  includeCrm: boolean;
};

export const DEFAULT_ONBOARDING_PATH_CONFIG: OnboardingPathConfig = {
  productIds: (bundledConfig.productIds ?? []).map(String),
  includeCrm: bundledConfig.includeCrm !== false
};

/** Normalizes a parsed config; returns null when it has no usable product list. */
export function normalizePathConfig(raw: unknown): OnboardingPathConfig | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as { productIds?: unknown; includeCrm?: unknown };
  if (!Array.isArray(value.productIds)) return null;
  const productIds = [...new Set(value.productIds.map((id) => String(id).trim()).filter(Boolean))];
  return { productIds, includeCrm: value.includeCrm !== false };
}

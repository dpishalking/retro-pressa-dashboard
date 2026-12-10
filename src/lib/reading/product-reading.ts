import { buildProductLevel } from "@/lib/onboarding-quiz/path";
import { readingLayoutFor } from "@/lib/onboarding-quiz/reading";
import type { ReadingBlock } from "@/lib/onboarding-quiz/reading-types";
import type { ProductTrainingModule } from "@/types/training";

export type ProductReadingGroup = { id: string; title: string; emoji: string; blocks: ReadingBlock[] };

/**
 * The quiz reading layouts grouped like the quiz steps (what / who / why / objections / pitch), for the knowledge-base
 * product page. Only when every step has a layout written for the current text; otherwise the page uses the generic renderer.
 */
export function productReadingGroups(product: ProductTrainingModule): ProductReadingGroup[] | undefined {
  try {
    const level = buildProductLevel(product);
    if (!level.steps.length) return undefined;
    const groups: ProductReadingGroup[] = [];
    for (const step of level.steps) {
      const blocks = readingLayoutFor(product.id, step.id, step.blocks);
      if (!blocks) return undefined;
      groups.push({ id: step.id, title: step.title, emoji: step.emoji, blocks });
    }
    return groups;
  } catch {
    return undefined;
  }
}

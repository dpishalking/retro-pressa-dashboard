import { createHash } from "node:crypto";
import type { OnbBlock } from "@/lib/onboarding-quiz/types";
import type { ReadingBlock, ReadingProductLayout } from "@/lib/onboarding-quiz/reading-types";
import personalNewspaper from "../../../data/onboarding/reading/personal-newspaper.json";
import retroNewspaper from "../../../data/onboarding/reading/retro-newspaper.json";
import personalMagazine from "../../../data/onboarding/reading/personal-magazine.json";
import lifeStory from "../../../data/onboarding/reading/life-story.json";
import glossyMagazine from "../../../data/onboarding/reading/glossy-magazine.json";

/**
 * Reading layouts are bundled with the build (no dependency on prod data files), so they ship with every deploy.
 * A layout is used only while the catalog text of its step is unchanged (sourceHash); otherwise the step falls back
 * to the generic renderer, so a catalog edit can never show stale or wrong text.
 */
export const READING_LAYOUTS: ReadingProductLayout[] = [
  personalNewspaper,
  retroNewspaper,
  personalMagazine,
  lifeStory,
  glossyMagazine
] as ReadingProductLayout[];

export function normalizeReadingText(text: string) {
  return text.replace(/\*\*/g, "").replace(/\s+/g, " ").trim().toLowerCase();
}

/** The source text of a step, as the manager would read it without layout. */
export function stepSourceText(blocks: OnbBlock[]) {
  return blocks.map((block) => [block.heading, block.text].filter(Boolean).join("\n")).join("\n\n");
}

export function stepSourceHash(blocks: OnbBlock[]) {
  return createHash("sha1").update(normalizeReadingText(stepSourceText(blocks))).digest("hex").slice(0, 12);
}

/** Layout for a step when its text is exactly the one the layout was written for. */
export function readingLayoutFor(productId: string, stepId: string, blocks: OnbBlock[]): ReadingBlock[] | undefined {
  const layout = READING_LAYOUTS.find((item) => item.productId === productId)?.steps[stepId];
  if (!layout || !layout.blocks.length) return undefined;
  return layout.sourceHash === stepSourceHash(blocks) ? layout.blocks : undefined;
}

/** Text pieces of a block that must come word for word from the source (title/emoji are free labels). */
export function verbatimPieces(block: ReadingBlock): string[] {
  const pieces: string[] = [];
  if (block.lead) pieces.push(block.lead);
  if (block.body) pieces.push(...block.body.split(/\n\s*\n/));
  if (block.items) pieces.push(...block.items);
  if (block.columns) pieces.push(...block.columns.map((column) => column.body ?? ""));
  if (block.note) pieces.push(block.note);
  return pieces.map((piece) => piece.trim()).filter(Boolean);
}

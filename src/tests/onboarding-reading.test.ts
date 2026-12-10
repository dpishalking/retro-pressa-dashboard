import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { buildProductLevel } from "@/lib/onboarding-quiz/path";
import {
  READING_LAYOUTS,
  normalizeReadingText,
  readingLayoutFor,
  stepSourceHash,
  stepSourceText,
  verbatimPieces
} from "@/lib/onboarding-quiz/reading";
import type { ReadingBlock, ReadingStepLayout } from "@/lib/onboarding-quiz/reading-types";

/**
 * Reading layouts of the quiz steps: every product step has one, it is written for the current catalog text (hash),
 * and it contains no text that is not in the catalog (no invented facts).
 */
const TYPES = new Set(["text", "key", "tip", "warn", "list", "steps", "chips", "compare", "quotes", "say", "cards", "tiles", "gallery"]);
/** Steps that have no fitting picture in the company's own images yet (reported to the owner, not filled with stock). */
const NO_IMAGE_YET = ["life-story/who", "life-story/why", "life-story/objections"];
const WORD = /[\p{L}\p{N}]+/gu;

function words(text: string) {
  return normalizeReadingText(text).match(WORD) ?? [];
}

function main() {
  const root = process.cwd();
  const raw = JSON.parse(readFileSync(path.join(root, "data/training/products.json"), "utf8"));
  const products: Array<{ id: string }> = Array.isArray(raw) ? raw : raw.products;
  const config = JSON.parse(readFileSync(path.join(root, "data/onboarding/path.json"), "utf8")) as { productIds: string[] };

  let steps = 0;
  for (const productId of config.productIds) {
    const product = products.find((item) => item.id === productId);
    assert.ok(product, `product ${productId} in catalog`);
    const layout = READING_LAYOUTS.find((item) => item.productId === productId);
    assert.ok(layout, `reading layout file for ${productId}`);
    const level = buildProductLevel(product as never);
    assert.deepEqual(Object.keys(layout.steps).sort(), level.steps.map((step) => step.id).sort(), `${productId}: layout steps = quiz steps`);

    for (const step of level.steps) {
      steps += 1;
      const where = `${productId}/${step.id}`;
      const entry: ReadingStepLayout = layout.steps[step.id];
      assert.equal(entry.sourceHash, stepSourceHash(step.blocks), `${where}: layout is written for the current catalog text (run scripts/update-onboarding-reading-hashes.ts after re-checking it)`);
      const blocks = readingLayoutFor(productId, step.id, step.blocks);
      assert.ok(blocks && blocks.length >= 1, `${where}: layout served`);

      const source = normalizeReadingText(stepSourceText(step.blocks));
      const used = new Set<string>();
      let imageCount = 0;
      for (const block of blocks as ReadingBlock[]) {
        assert.ok(TYPES.has(block.type), `${where}: known block type ${block.type}`);
        if (block.type === "gallery") {
          assert.ok(block.images?.length, `${where}: gallery has images`);
          for (const image of block.images ?? []) {
            assert.ok(image.caption.trim(), `${where}: image has a caption`);
            if (image.src.startsWith("/")) assert.ok(existsSync(path.join(root, "public", image.src)), `${where}: image file exists: ${image.src}`);
            else assert.ok(image.src.startsWith("https://"), `${where}: image is a local file or https`);
          }
          imageCount += block.images?.length ?? 0;
          continue;
        }
        assert.ok(block.emoji && block.title, `${where}: block has emoji and title`);
        if (block.type === "cards") assert.equal(block.emojis?.length, block.items?.length, `${where}/${block.title}: one emoji per card`);
        if (block.type === "tiles") assert.ok((block.columns?.length ?? 0) >= 2 && block.columns?.every((column) => column.emoji && column.title), `${where}/${block.title}: tiles have emoji and label`);
        const pieces = verbatimPieces(block);
        if (block.type !== "tiles") assert.ok(pieces.length > 0, `${where}/${block.title}: block has text`);
        if (block.type === "compare") assert.equal(block.columns?.length, 2, `${where}/${block.title}: compare has 2 columns`);
        if (["list", "steps", "chips", "quotes", "cards"].includes(block.type)) assert.ok((block.items?.length ?? 0) >= 1, `${where}/${block.title}: has items`);
        for (const piece of pieces) {
          assert.ok(source.includes(normalizeReadingText(piece)), `${where}/${block.title}: text is not verbatim from the catalog: «${piece}»`);
          for (const word of words(piece)) used.add(word);
        }
      }
      const hasImage = imageCount > 0;
      assert.equal(!hasImage, NO_IMAGE_YET.includes(where), `${where}: ${hasImage ? "has an image but is listed in NO_IMAGE_YET" : "has no image (add one or list it in NO_IMAGE_YET)"}`);
      // Nothing important dropped: at least 90% of the source words are shown.
      const sourceWords = words(step.blocks.map((block) => block.text).join("\n\n"));
      const shown = sourceWords.filter((word) => used.has(word)).length / sourceWords.length;
      assert.ok(shown >= 0.9, `${where}: layout keeps ${(shown * 100).toFixed(0)}% of the source words (need >= 90%)`);
    }
  }
  assert.equal(steps, 25, "all 25 steps (5 products x 5) have a layout");

  // A catalog edit makes the layout step down to the plain renderer instead of showing stale text.
  const first = buildProductLevel(products.find((item) => item.id === config.productIds[0]) as never).steps[0];
  assert.ok(readingLayoutFor(config.productIds[0], first.id, first.blocks));
  const edited = [{ ...first.blocks[0], text: `${first.blocks[0].text} (правка)` }, ...first.blocks.slice(1)];
  assert.equal(readingLayoutFor(config.productIds[0], first.id, edited), undefined);
  assert.equal(readingLayoutFor("unknown-product", "what", first.blocks), undefined);

  console.log(`onboarding-reading.test.ts: ${steps} step layouts OK`);
}

main();

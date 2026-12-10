/**
 * Re-computes `sourceHash` for every step in data/onboarding/reading/*.json from the current catalog text.
 * Run after editing a product in data/training/products.json AND re-checking its reading layout:
 *   npx tsx scripts/update-onboarding-reading-hashes.ts
 * (`npm test` fails while a layout's hash does not match, so stale layouts never ship silently.)
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { buildProductLevel } from "../src/lib/onboarding-quiz/path";
import { stepSourceHash } from "../src/lib/onboarding-quiz/reading";

const root = process.cwd();
const products = JSON.parse(readFileSync(path.join(root, "data/training/products.json"), "utf8"));
const list: Array<{ id: string }> = Array.isArray(products) ? products : products.products;
const config = JSON.parse(readFileSync(path.join(root, "data/onboarding/path.json"), "utf8")) as { productIds: string[] };

for (const productId of config.productIds) {
  const product = list.find((item) => item.id === productId);
  if (!product) continue;
  const file = path.join(root, "data/onboarding/reading", `${productId}.json`);
  let text = readFileSync(file, "utf8");
  for (const step of buildProductLevel(product as never).steps) {
    const re = new RegExp(`("${step.id}": \\{\\s*"sourceHash": ")[^"]*(")`);
    if (!re.test(text)) {
      console.warn(`no layout for ${productId}/${step.id}`);
      continue;
    }
    text = text.replace(re, `$1${stepSourceHash(step.blocks)}$2`);
  }
  writeFileSync(file, text);
  console.log("updated", productId);
}

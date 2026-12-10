import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { inlineNumbered, smartBlocks } from "@/lib/reading/smart-blocks";
import type { ReadingBlock } from "@/lib/onboarding-quiz/reading-types";

/**
 * Knowledge-base generic renderer: any catalog text (all products, text materials, FAQ answers) renders as blocks,
 * shows only its own words (nothing invented, nothing lost), and never throws on odd admin input.
 */
const norm = (text: string) => text.replace(/\*\*/g, "").replace(/\s+/g, " ").trim().toLowerCase();
const words = (text: string) => norm(text).match(/[\p{L}\p{N}]+/gu) ?? [];
const GENERIC_TITLES = new Set(["Не путать и не обещать", "Что говорят клиенты"]);

function pieces(block: ReadingBlock) {
  return [
    block.lead,
    ...(block.body ?? "").split(/\n\s*\n/),
    ...(block.items ?? []),
    ...(block.columns ?? []).flatMap((column) => [column.title, column.body ?? ""]),
    block.note
  ]
    .map((item) => (item ?? "").trim())
    .filter(Boolean);
}

function check(where: string, source: string) {
  const blocks = smartBlocks(source);
  if (!source.trim()) return assert.equal(blocks.length, 0);
  assert.ok(blocks.length > 0, `${where}: renders`);
  const src = norm(source);
  const used = new Set<string>();
  for (const block of blocks) {
    if (block.title && !GENERIC_TITLES.has(block.title)) assert.ok(src.includes(norm(block.title)), `${where}: title from text «${block.title}»`);
    for (const piece of pieces(block)) {
      // Sentences are re-joined with single spaces and list items lose a trailing ";", so compare word sequences.
      const ws = words(piece).join(" ");
      assert.ok(words(source).join(" ").includes(ws), `${where}: invented text «${piece.slice(0, 80)}»`);
      for (const word of words(piece)) used.add(word);
    }
    if (block.title) for (const word of words(block.title)) used.add(word);
  }
  const all = words(source).filter((word) => !/^\d{1,2}$/.test(word));
  const kept = all.filter((word) => used.has(word)).length / all.length;
  assert.ok(kept >= 0.97, `${where}: keeps ${(kept * 100).toFixed(1)}% of the words`);
}

const root = process.cwd();
const raw = JSON.parse(readFileSync(path.join(root, "data/training/products.json"), "utf8"));
const products: Array<Record<string, unknown> & { id: string; materials: Array<{ type: string; title: string; content?: string }> }> =
  Array.isArray(raw) ? raw : raw.products;
const FIELDS = ["description", "targetAudience", "clientProblems", "emotions", "purchaseReasons", "objections", "presentationGuide"];
let count = 0;
for (const product of products) {
  for (const field of FIELDS) {
    check(`${product.id}.${field}`, String(product[field] ?? ""));
    count += 1;
  }
  for (const material of product.materials ?? []) {
    if (material.type === "text" && material.content) {
      check(`${product.id} material «${material.title}»`, material.content);
      count += 1;
    }
  }
}
const kb = JSON.parse(readFileSync(path.join(root, "data/training/knowledge-base.json"), "utf8"));
for (const entry of kb.entries ?? []) {
  check(`faq «${entry.question}»`, String(entry.answer ?? ""));
  count += 1;
}

// Shapes on known text.
const emotions = smartBlocks("1. Удивление. 2. Разговоры за столом. 3. Можно упаковать: конверт, папка или тубус. На сайте указано, что упаковку можно подобрать.");
assert.equal(emotions[0].type, "cards");
assert.equal(emotions[0].items?.length, 3);
assert.equal(emotions[0].note, "На сайте указано, что упаковку можно подобрать.");
assert.equal(inlineNumbered("Версия 2. Шаг 1. без порядка"), null);
const objections = smartBlocks("«А подойдёт ли дата?»\n«Найдётся ли издание?»");
assert.equal(objections[0].type, "quotes");
const mixed = smartBlocks("Варианты: газета или журнал. Это не поздравительная газета. Не обещать архивный подлинник.");
assert.deepEqual(mixed.map((block) => block.type), ["text", "warn"]);
assert.equal(mixed[1].items?.length, 2);
const labelled = smartBlocks("Ключевая идея: Машина времени.\n\nКак объяснять клиенту:\nв одном абзаце\n\nЭто настоящая газета.");
assert.deepEqual(labelled.map((block) => block.type), ["key", "say"]);
assert.equal(labelled[1].body, "Это настоящая газета.");
const compare = smartBlocks("Оригинал — подлинник со склада. Репродукция — печать на специальной бумаге.");
assert.equal(compare[0].type, "compare");
// Odd admin input never throws.
for (const odd of ["", "   ", "1.", "«", "Ключевая идея:", "— a\n— b", "a;\nb;", "Как объяснять клиенту:"]) smartBlocks(odd);

console.log(`smart-blocks.test.ts: ${count} texts OK`);

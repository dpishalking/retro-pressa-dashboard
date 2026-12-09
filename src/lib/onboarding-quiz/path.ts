import type { ProductMaterial, ProductTrainingModule, QuizQuestion, TrainingTrackModule } from "@/types/training";
import { isFinalExamProduct } from "@/lib/training/final-exam";
import {
  ONB_LONG_STEP_CHARS,
  ONB_MAX_QUESTIONS_PER_STEP,
  ONB_MAX_STEPS_PER_PRODUCT,
  ONB_MIN_STEPS_PER_PRODUCT
} from "@/lib/onboarding-quiz/constants";
import { DEFAULT_ONBOARDING_PATH_CONFIG, type OnboardingPathConfig } from "@/lib/onboarding-quiz/path-config";
import type { OnbBlock, OnbLevel, OnbMedia, OnbPath, OnbQuestion, OnbStep } from "@/lib/onboarding-quiz/types";

type ProductField = keyof Pick<
  ProductTrainingModule,
  "description" | "targetAudience" | "clientProblems" | "emotions" | "purchaseReasons" | "objections" | "presentationGuide"
>;

/** The 7 product sections folded into 5 short steps (long ones split further). */
const PRODUCT_STEP_GROUPS: Array<{
  key: string;
  title: string;
  emoji: string;
  fields: Array<{ field: ProductField; heading?: string }>;
  mediaSections: string[];
}> = [
  { key: "what", title: "Что это за продукт", emoji: "🗞️", fields: [{ field: "description" }], mediaSections: ["description"] },
  {
    key: "who",
    title: "Для кого и какую задачу решает",
    emoji: "🎯",
    fields: [
      { field: "targetAudience", heading: "Для кого подходит" },
      { field: "clientProblems", heading: "Какие задачи клиента закрывает" }
    ],
    mediaSections: ["targetAudience", "clientProblems"]
  },
  {
    key: "why",
    title: "Эмоции и поводы для покупки",
    emoji: "💛",
    fields: [
      { field: "emotions", heading: "Какие эмоции вызывает" },
      { field: "purchaseReasons", heading: "Основные поводы для покупки" }
    ],
    mediaSections: ["emotions", "purchaseReasons"]
  },
  { key: "objections", title: "Частые возражения", emoji: "💬", fields: [{ field: "objections" }], mediaSections: ["objections"] },
  {
    key: "pitch",
    title: "Как презентовать",
    emoji: "🎤",
    fields: [{ field: "presentationGuide" }],
    mediaSections: ["presentationGuide", "gallery"]
  }
];

function stepTextLength(step: Pick<OnbStep, "blocks">) {
  return step.blocks.reduce((sum, block) => sum + block.text.length + (block.heading?.length ?? 0), 0);
}

function paragraphs(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/** Split a step into two halves by paragraphs. Returns null when it cannot be split. */
export function splitStep(step: OnbStep, secondId = `${step.id}-2`): [OnbStep, OnbStep] | null {
  // Flatten into (heading, paragraph) units so headings travel with their first paragraph.
  const units: Array<{ heading?: string; text: string }> = [];
  for (const block of step.blocks) {
    paragraphs(block.text).forEach((paragraph, index) => {
      units.push({ heading: index === 0 ? block.heading : undefined, text: paragraph });
    });
  }
  if (units.length < 2) return null;

  const total = units.reduce((sum, unit) => sum + unit.text.length, 0);
  let acc = 0;
  let cut = 1;
  for (let index = 0; index < units.length - 1; index += 1) {
    acc += units[index].text.length;
    cut = index + 1;
    if (acc >= total / 2) break;
  }

  const toBlocks = (slice: typeof units, carryHeading?: string): OnbBlock[] => {
    const blocks: OnbBlock[] = [];
    slice.forEach((unit, index) => {
      const heading = unit.heading ?? (index === 0 ? carryHeading : undefined);
      if (heading || blocks.length === 0) {
        blocks.push({ heading, text: unit.text });
      } else {
        blocks[blocks.length - 1].text += `\n\n${unit.text}`;
      }
    });
    return blocks;
  };

  // Heading that is "open" at the cut point, so part two keeps context.
  let openHeading: string | undefined;
  for (let index = 0; index < cut; index += 1) if (units[index].heading) openHeading = units[index].heading;

  const first: OnbStep = { ...step, blocks: toBlocks(units.slice(0, cut)), questionIds: [] };
  const second: OnbStep = {
    ...step,
    id: secondId,
    title: step.title,
    blocks: toBlocks(units.slice(cut), openHeading),
    media: [],
    questionIds: []
  };
  return [first, second];
}

/** Keep steps short: split the longest while there is room, and reach the minimum step count. */
export function balanceSteps(steps: OnbStep[], options: { min: number; max: number; longChars: number }): OnbStep[] {
  const result = [...steps];
  for (let guard = 0; guard < 20 && result.length < options.max; guard += 1) {
    let longest = -1;
    let longestLen = 0;
    result.forEach((step, index) => {
      const len = stepTextLength(step);
      if (len > longestLen) {
        longestLen = len;
        longest = index;
      }
    });
    const needMore = result.length < options.min;
    if (longest < 0 || (!needMore && longestLen <= options.longChars)) break;
    if (needMore && longestLen < 400) break;
    const base = result[longest].id.replace(/-\d+$/, "");
    let suffix = 2;
    while (result.some((step) => step.id === `${base}-${suffix}`)) suffix += 1;
    const split = splitStep(result[longest], `${base}-${suffix}`);
    if (!split) break;
    result.splice(longest, 1, split[0], split[1]);
  }
  // Number the parts of a split step: "Как презентовать · 1/2", "· 2/2".
  const totals = new Map<string, number>();
  for (const step of result) totals.set(step.title, (totals.get(step.title) ?? 0) + 1);
  const seen = new Map<string, number>();
  return result.map((step) => {
    const total = totals.get(step.title) ?? 1;
    if (total < 2) return step;
    const part = (seen.get(step.title) ?? 0) + 1;
    seen.set(step.title, part);
    return { ...step, title: `${step.title} · ${part}/${total}` };
  });
}

const WORD_RE = /[\p{L}\p{N}]+/gu;

function stems(text: string): Set<string> {
  const set = new Set<string>();
  for (const match of text.toLowerCase().matchAll(WORD_RE)) {
    const word = match[0];
    if (word.length < 5) continue;
    set.add(word.slice(0, 6));
  }
  return set;
}

/** "what-2" (a split part of the "what" step) -> "what". */
function baseStepId(id: string) {
  return id.replace(/-\d+$/, "");
}

/**
 * Put 2–3 questions after the step they belong to, at most ONB_MAX_QUESTIONS_PER_STEP per step.
 * A question with an explicit `step` ("what" | "who" | "why" | "objections" | "pitch") goes to that step
 * (spread over its parts when the step was split). Questions without it are placed by word overlap.
 * Extra questions stay for the final test only.
 */
export function assignQuestionsToSteps(steps: OnbStep[], questions: OnbQuestion[]): OnbStep[] {
  const cap = ONB_MAX_QUESTIONS_PER_STEP;
  const buckets: OnbQuestion[][] = steps.map(() => []);
  const pinned = new Set<string>();

  // 1. Explicit placement.
  const rest: OnbQuestion[] = [];
  for (const question of questions) {
    const key = question.step?.trim();
    const candidates = key ? steps.map((step, index) => ({ step, index })).filter((item) => baseStepId(item.step.id) === key) : [];
    const target = candidates
      .filter((item) => buckets[item.index].length < cap)
      .sort((a, b) => buckets[a.index].length - buckets[b.index].length || a.index - b.index)[0];
    if (!target) {
      rest.push(question);
      continue;
    }
    buckets[target.index].push(question);
    pinned.add(question.id);
  }

  // 2. The rest by word overlap with the step text.
  const stepStems = steps.map((step) => stems(step.blocks.map((block) => `${block.heading ?? ""} ${block.text}`).join(" ")));
  const scored = rest.map((question, order) => {
    const qStems = stems(`${question.text} ${question.answers.map((answer) => answer.text).join(" ")}`);
    const scores = stepStems.map((set) => {
      let hits = 0;
      for (const stem of qStems) if (set.has(stem)) hits += 1;
      return hits;
    });
    return { question, order, scores, best: Math.max(0, ...scores) };
  });

  // Most confident questions first; ties keep the author's order.
  for (const item of [...scored].sort((a, b) => b.best - a.best || a.order - b.order)) {
    const ranked = item.scores
      .map((score, index) => ({ score, index }))
      .sort((a, b) => b.score - a.score || a.index - b.index);
    const target = ranked.find((entry) => buckets[entry.index].length < cap);
    if (target) buckets[target.index].push(item.question);
  }

  // Steps with fewer than 2 questions borrow from steps that have 3 (never an explicitly placed one).
  for (let index = 0; index < steps.length; index += 1) {
    while (buckets[index].length < 2) {
      let moved: OnbQuestion | undefined;
      for (let donor = 0; donor < buckets.length && !moved; donor += 1) {
        if (donor === index || buckets[donor].length <= 2) continue;
        for (let position = buckets[donor].length - 1; position >= 0; position -= 1) {
          if (pinned.has(buckets[donor][position].id)) continue;
          [moved] = buckets[donor].splice(position, 1);
          break;
        }
      }
      if (!moved) break;
      buckets[index].push(moved);
    }
  }

  return steps.map((step, index) => ({
    ...step,
    questionIds: buckets[index].sort((a, b) => a.sortOrder - b.sortOrder).map((question) => question.id)
  }));
}

function toOnbQuestions(levelId: string, questions: QuizQuestion[]): OnbQuestion[] {
  return [...questions]
    .filter((question) => question.type === "single" || question.type === "multiple")
    .filter((question) => question.answers.some((answer) => answer.isCorrect))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((question) => ({ ...question, id: `${levelId}/${question.id}`, originalId: question.id, levelId }));
}

function materialUrl(material: ProductMaterial) {
  return (material.embedUrl || material.url || "").trim();
}

function productMedia(
  product: ProductTrainingModule,
  sections: string[],
  withVideo: boolean,
  usedUrls: Set<string>
): OnbMedia[] {
  const media: OnbMedia[] = [];
  if (withVideo) {
    const video = product.materials.find((material) => material.type === "video" && materialUrl(material));
    if (video) media.push({ kind: "video", url: materialUrl(video), title: video.title });
  }
  const images = product.materials
    .filter((material) => material.type === "image" && material.url && material.sectionKey && sections.includes(material.sectionKey))
    .sort((a, b) => a.sortOrder - b.sortOrder);
  // The catalog often reuses one photo for several sections: show each picture once per level.
  for (const image of images) {
    const url = image.url as string;
    if (usedUrls.has(url) || media.filter((item) => item.kind === "image").length >= 2) continue;
    usedUrls.add(url);
    media.push({ kind: "image", url, title: image.title });
  }
  return media;
}

export function buildProductLevel(product: ProductTrainingModule): OnbLevel {
  const levelId = `p.${product.id}`;
  const steps: OnbStep[] = [];
  const usedUrls = new Set<string>();
  for (const group of PRODUCT_STEP_GROUPS) {
    const blocks: OnbBlock[] = group.fields
      .map(({ field, heading }) => ({ heading, text: String(product[field] ?? "").trim() }))
      .filter((block) => block.text);
    if (!blocks.length) continue;
    steps.push({
      id: group.key,
      title: group.title,
      emoji: group.emoji,
      blocks,
      media: productMedia(product, group.mediaSections, group.key === "what", usedUrls),
      questionIds: []
    });
  }
  const balanced = balanceSteps(steps, {
    min: ONB_MIN_STEPS_PER_PRODUCT,
    max: ONB_MAX_STEPS_PER_PRODUCT,
    longChars: ONB_LONG_STEP_CHARS
  });
  return {
    id: levelId,
    kind: "product",
    chapter: "products",
    sourceId: product.id,
    title: product.title,
    subtitle: product.shortDescription,
    coverImage: product.coverImage || undefined,
    steps: assignQuestionsToSteps(balanced, toOnbQuestions(levelId, product.questions))
  };
}

export function buildCrmLevel(module: TrainingTrackModule): OnbLevel {
  const levelId = `c.${module.id}`;
  const steps: OnbStep[] = [...module.sections]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .filter((section) => section.content.trim())
    .map((section, index) => ({
      id: `s${index + 1}`,
      title: section.title,
      emoji: index === 0 ? "🧭" : "📌",
      blocks: [{ text: section.content.trim() }],
      media: [],
      questionIds: []
    }));
  const videos = (module.videos ?? [])
    .filter((video) => video.embedUrl)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((video) => ({ kind: "video" as const, url: video.embedUrl as string, title: video.title }));
  const balanced = balanceSteps(steps, { min: 3, max: ONB_MAX_STEPS_PER_PRODUCT, longChars: 1400 });
  if (balanced[0]) balanced[0] = { ...balanced[0], media: videos };
  return {
    id: levelId,
    kind: "crm",
    chapter: "crm",
    sourceId: module.id,
    title: module.title,
    subtitle: module.shortDescription,
    steps: assignQuestionsToSteps(balanced, toOnbQuestions(levelId, module.questions))
  };
}

/**
 * Mandatory quiz path: the products listed in data/onboarding/path.json, in that order,
 * then the CRM modules (by sortOrder) when includeCrm is on (currently off: products only). Other products stay in the
 * catalog and in /training but are not part of the quiz, and their questions are not in
 * the final-test pool. Content comes from the live catalogs as is.
 */
export function buildOnboardingPath(
  products: ProductTrainingModule[],
  crmModules: TrainingTrackModule[],
  config: OnboardingPathConfig = DEFAULT_ONBOARDING_PATH_CONFIG
): OnbPath {
  const byId = new Map(products.map((product) => [product.id, product]));
  const chosen: ProductTrainingModule[] = [];
  for (const id of config.productIds) {
    const product = byId.get(id);
    if (!product || isFinalExamProduct(product) || chosen.includes(product)) continue;
    chosen.push(product);
  }
  const productLevels = chosen.map(buildProductLevel);
  const crmLevels = config.includeCrm
    ? [...crmModules]
        .filter((module) => module.stageId === "crm" || !module.stageId)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(buildCrmLevel)
    : [];
  const levels = [...productLevels, ...crmLevels].filter((level) => level.steps.length > 0);

  // Final-test pool = questions of the levels in the path only.
  const inPath = new Set(levels.map((level) => level.id));
  const questions = new Map<string, OnbQuestion>();
  for (const product of chosen) {
    for (const question of toOnbQuestions(`p.${product.id}`, product.questions)) {
      if (inPath.has(question.levelId)) questions.set(question.id, question);
    }
  }
  if (config.includeCrm) {
    for (const module of crmModules) {
      for (const question of toOnbQuestions(`c.${module.id}`, module.questions)) {
        if (inPath.has(question.levelId)) questions.set(question.id, question);
      }
    }
  }
  return { levels, questions };
}

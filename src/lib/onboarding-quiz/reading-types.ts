/**
 * Structured "reading page" of a quiz step: the same text as the catalog, re-chunked into short
 * blocks with emoji headings. Authored in data/onboarding/reading/<productId>.json.
 *
 * Text fields (lead, body, items, note, columns[].body) must be verbatim pieces of the step source text
 * (checked in CI); title/emoji/columns[].title are the only free-form labels.
 * `**word**` marks sparse bold. Paragraphs in `body` are separated by a blank line.
 */
export type ReadingBlockType =
  | "text" // plain section with an emoji heading
  | "key" // highlighted callout: main meaning / key idea
  | "tip" // soft hint (green)
  | "warn" // "do not confuse / do not promise" (red)
  | "list" // bullets
  | "steps" // numbered
  | "chips" // short enumerations as pills
  | "compare" // two columns side by side
  | "quotes" // client phrases / objections
  | "say" // what to tell the client (speech card)
  | "cards" // items as a grid of emoji cards (emotions, occasions); `emojis` is parallel to `items`
  | "tiles" // short emoji tiles from `columns` (title = free label, body optional)
  | "gallery"; // pictures from public/ (existing company images) with captions

export type ReadingColumn = { emoji?: string; title: string; body?: string };

export type ReadingImage = { src: string; caption: string };

export type ReadingBlock = {
  type: ReadingBlockType;
  /** Required for every block except `gallery`, where heading is optional. */
  emoji?: string;
  title?: string;
  lead?: string;
  body?: string;
  items?: string[];
  columns?: ReadingColumn[];
  note?: string;
  /** cards: one emoji per item. */
  emojis?: string[];
  /** cards: "quote" shows items as client phrases in «». */
  variant?: "quote";
  /** gallery: local files under public/ (or https). */
  images?: ReadingImage[];
};

export type ReadingStepLayout = { sourceHash: string; blocks: ReadingBlock[] };
export type ReadingProductLayout = { productId: string; steps: Record<string, ReadingStepLayout> };

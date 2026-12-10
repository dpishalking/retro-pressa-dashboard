"use client";

import type { ReactNode } from "react";
import { ZoomImage } from "@/components/reading/zoom-image";
import { smartBlocks } from "@/lib/reading/smart-blocks";
import { Quote } from "lucide-react";
import type { ReadingBlock } from "@/lib/onboarding-quiz/reading-types";
import type { LevelStep } from "./types";

/** `**bold**` → <strong>; optionally upper-cases the first letter (list items cut from the middle of a sentence). */
function rich(text: string, capitalize = false): ReactNode {
  const parts = text.split("**");
  let capped = !capitalize;
  return parts.map((part, index) => {
    let value = part;
    if (!capped && value) {
      value = value.charAt(0).toUpperCase() + value.slice(1);
      capped = true;
    }
    return index % 2 === 1 ? (
      <strong key={index} className="font-extrabold text-slate-900">
        {value}
      </strong>
    ) : (
      <span key={index}>{value}</span>
    );
  });
}

function paragraphs(body?: string) {
  return (body ?? "")
    .split(/\n\s*\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function Tile({ emoji, tone = "rose" }: { emoji: string; tone?: "rose" | "amber" | "green" | "red" | "stone" }) {
  const tones = {
    rose: "bg-rose-50",
    amber: "bg-amber-100",
    green: "bg-emerald-100",
    red: "bg-rose-100",
    stone: "bg-stone-100"
  } as const;
  return (
    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xl leading-none ${tones[tone]}`} aria-hidden>
      {emoji}
    </span>
  );
}

function Heading({ block, tone, label }: { block: { emoji?: string; title?: string }; tone?: Parameters<typeof Tile>[0]["tone"]; label?: boolean }) {
  if (!block.title) return null;
  return (
    <div className="mb-3 flex items-center gap-3">
      <Tile emoji={block.emoji ?? "•"} tone={tone} />
      {label ? (
        <h3 className="text-[12.5px] font-black uppercase tracking-[0.08em] text-amber-700">{block.title}</h3>
      ) : (
        <h3 className="text-[19px] font-black leading-tight text-slate-950">{block.title}</h3>
      )}
    </div>
  );
}

function Paragraphs({ body, className = "" }: { body?: string; className?: string }) {
  const items = paragraphs(body);
  if (!items.length) return null;
  return (
    <div className={`space-y-3 ${className}`}>
      {items.map((paragraph, index) => (
        <p key={index} className="whitespace-pre-line text-[16px] leading-[1.7] text-slate-700">
          {rich(paragraph, true)}
        </p>
      ))}
    </div>
  );
}

function Lead({ text }: { text?: string }) {
  return text ? <p className="mb-3 text-[16px] font-semibold leading-[1.6] text-slate-800">{rich(text, true)}</p> : null;
}

function Note({ text }: { text?: string }) {
  return text ? <p className="mt-3 text-[15px] leading-[1.65] text-slate-600">{rich(text, true)}</p> : null;
}

function Bullets({ items, tone = "rose" }: { items: string[]; tone?: "rose" | "red" }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item, index) => (
        <li key={index} className="flex gap-3 text-[16px] leading-[1.65] text-slate-700">
          <span className={`mt-[0.62em] h-2 w-2 shrink-0 rounded-full ${tone === "red" ? "bg-rose-500" : "bg-rose-400"}`} aria-hidden />
          <span>{rich(item, true)}</span>
        </li>
      ))}
    </ul>
  );
}

function Numbered({ items }: { items: string[] }) {
  return (
    <ol className="space-y-3">
      {items.map((item, index) => (
        <li key={index} className="flex gap-3 text-[16px] leading-[1.65] text-slate-700">
          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-rose-600 text-[13px] font-black text-white">{index + 1}</span>
          <span className="pt-0.5">{rich(item, true)}</span>
        </li>
      ))}
    </ol>
  );
}

function Gallery({ block }: { block: ReadingBlock }) {
  const images = block.images ?? [];
  if (!images.length) return null;
  const cols = images.length === 1 ? "grid-cols-1" : images.length === 2 ? "grid-cols-2" : images.length === 3 ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-4";
  return (
    <div>
      {block.title ? <Heading block={block} /> : null}
      <div className={`grid gap-2.5 sm:gap-3 ${cols}`}>
        {images.map((image, index) => (
          <figure key={index} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-stone-50">
            <div className="flex flex-1 items-center justify-center p-2 sm:p-3">
              <ZoomImage
                src={image.src}
                alt={image.caption}
                caption={image.caption}
                className={`mx-auto w-auto max-w-full rounded-lg object-contain shadow-sm ${images.length === 1 ? "max-h-[380px] sm:max-h-[440px]" : "max-h-[200px] sm:max-h-[300px]"}`}
              />
            </div>
            <figcaption className="px-3 pb-3 text-center text-[12.5px] font-medium leading-snug text-slate-500">{image.caption}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

function BlockView({ block }: { block: ReadingBlock }) {
  switch (block.type) {
    case "gallery":
      return <Gallery block={block} />;
    case "cards":
      return (
        <div>
          <Heading block={block} />
          <Lead text={block.lead} />
          <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3">
            {(block.items ?? []).map((item, index) => (
              <div key={index} className="flex gap-3 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-[0_1px_0_rgba(0,0,0,0.03)] sm:p-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-rose-50 text-[24px] leading-none" aria-hidden>
                  {block.emojis?.[index] ?? "✨"}
                </span>
                <p className={`self-center text-[15.5px] leading-[1.55] text-slate-700 ${block.variant === "quote" ? "font-semibold italic text-slate-800" : ""}`}>
                  {block.variant === "quote" ? "«" : null}
                  {rich(item, true)}
                  {block.variant === "quote" ? "»" : null}
                </p>
              </div>
            ))}
          </div>
          <Note text={block.note} />
        </div>
      );
    case "tiles":
      return (
        <div>
          <Heading block={block} />
          <Lead text={block.lead} />
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
            {(block.columns ?? []).map((column, index) => (
              <div key={index} className="flex flex-col items-center gap-1.5 rounded-2xl border border-rose-100 bg-rose-50/60 px-3 py-4 text-center">
                <span className="text-[30px] leading-none" aria-hidden>
                  {column.emoji}
                </span>
                <p className="text-[15px] font-extrabold leading-tight text-slate-900">{column.title}</p>
                {column.body ? <p className="text-[13.5px] leading-snug text-slate-600">{rich(column.body, true)}</p> : null}
              </div>
            ))}
          </div>
          <Note text={block.note} />
        </div>
      );
    case "key":
      return (
        <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 via-amber-50 to-orange-50 p-4 sm:p-5">
          <Heading block={block} tone="amber" label />
          <Lead text={block.lead} />
          <div className="space-y-3 [&_p]:text-[17px] [&_p]:font-medium [&_p]:leading-[1.65] [&_p]:text-amber-950">
            <Paragraphs body={block.body} />
          </div>
          <Note text={block.note} />
        </div>
      );
    case "tip":
      return (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5">
          <Heading block={block} tone="green" />
          <Lead text={block.lead} />
          <div className="[&_p]:text-emerald-950">
            <Paragraphs body={block.body} />
          </div>
          {block.items?.length ? <Bullets items={block.items} /> : null}
          <Note text={block.note} />
        </div>
      );
    case "warn":
      return (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:p-5">
          <Heading block={block} tone="red" />
          <Lead text={block.lead} />
          <div className="[&_p]:text-rose-950">
            <Paragraphs body={block.body} />
          </div>
          {block.items?.length ? <Bullets items={block.items} tone="red" /> : null}
          <Note text={block.note} />
        </div>
      );
    case "say":
      return (
        <div className="relative rounded-2xl border border-stone-200 bg-stone-50 p-4 pl-5 sm:p-5 sm:pl-6">
          <span className="absolute inset-y-4 left-0 w-1 rounded-r-full bg-rose-400" aria-hidden />
          <Heading block={block} tone="stone" />
          <div className="relative">
            <Quote className="absolute -left-0.5 -top-1 h-5 w-5 rotate-180 text-rose-200" aria-hidden />
            <Paragraphs body={block.body} className="pl-6 [&_p]:italic [&_p]:text-slate-700 [&_strong]:not-italic" />
          </div>
        </div>
      );
    case "compare":
      return (
        <div>
          <Heading block={block} />
          <Lead text={block.lead} />
          <div className="grid gap-3 sm:grid-cols-2">
            {(block.columns ?? []).map((column, index) => (
              <div
                key={index}
                className={`rounded-2xl border p-4 ${index === 0 ? "border-stone-200 bg-stone-50" : "border-rose-200 bg-rose-50/60"}`}
              >
                <p className="mb-2 flex items-center gap-2 text-[16px] font-black text-slate-950">
                  {column.emoji ? <span className="text-xl leading-none" aria-hidden>{column.emoji}</span> : null}
                  {column.title}
                </p>
                <p className="text-[15.5px] leading-[1.65] text-slate-700">{rich(column.body ?? "", true)}</p>
              </div>
            ))}
          </div>
          <Note text={block.note} />
        </div>
      );
    case "chips":
      return (
        <div>
          <Heading block={block} />
          <Lead text={block.lead} />
          <div className="flex flex-wrap gap-2">
            {(block.items ?? []).map((item, index) => (
              <span key={index} className="rounded-full border border-rose-100 bg-rose-50 px-3.5 py-1.5 text-[15px] font-semibold text-rose-900">
                {item}
              </span>
            ))}
          </div>
          <Note text={block.note} />
        </div>
      );
    case "quotes":
      return (
        <div>
          <Heading block={block} />
          <Lead text={block.lead} />
          <div className="flex flex-col items-start gap-2">
            {(block.items ?? []).map((item, index) => (
              <p
                key={index}
                className="max-w-full rounded-2xl rounded-tl-md border border-stone-200 bg-white px-4 py-2.5 text-[16px] font-semibold leading-snug text-slate-800 shadow-[0_1px_0_rgba(0,0,0,0.04)]"
              >
                <span className="mr-1 text-rose-400">«</span>
                {rich(item, true)}
                <span className="ml-0.5 text-rose-400">»</span>
              </p>
            ))}
          </div>
          <Note text={block.note} />
        </div>
      );
    case "steps":
      return (
        <div>
          <Heading block={block} />
          <Lead text={block.lead} />
          <Numbered items={block.items ?? []} />
          <Note text={block.note} />
        </div>
      );
    case "list":
      return (
        <div>
          <Heading block={block} />
          <Lead text={block.lead} />
          <Bullets items={block.items ?? []} />
          <Note text={block.note} />
        </div>
      );
    default:
      return (
        <div>
          <Heading block={block} />
          <Lead text={block.lead} />
          <Paragraphs body={block.body} />
          {block.items?.length ? <Bullets items={block.items} /> : null}
          <Note text={block.note} />
        </div>
      );
  }
}

export function ReadingLayout({ blocks }: { blocks: ReadingBlock[] }) {
  return (
    <div className="oq-read space-y-6">
      {blocks.map((block, index) => (
        <section key={index} className="oq-read__block" style={{ ["--i" as string]: index }}>
          <BlockView block={block} />
        </section>
      ))}
    </div>
  );
}

/* ——— Fallback: text of a step that has no layout (new product, or the catalog text was edited) ——— */

type Labelled = { kind: "key" | "say" | "tip" | "warn" | "quotes" | "plain"; label?: string; text: string; lines?: string[] };

const LABELS: Array<{ re: RegExp; kind: Labelled["kind"]; emoji: string }> = [
  { re: /^(Ключевая идея|Главный смысл продукта|Главный эмоциональный результат|Что продаём по смыслу)\s*:\s*/i, kind: "key", emoji: "💡" },
  { re: /^(Как объяснять клиенту|Короткая формулировка для менеджера)\s*:\s*/i, kind: "say", emoji: "🗣️" },
  { re: /^(Совет менеджера)\s*:\s*/i, kind: "tip", emoji: "💡" },
  { re: /^(Не путать|Не обещать|Это не)\b/i, kind: "warn", emoji: "⚠️" }
];

function classify(paragraph: string): Labelled {
  const lines = paragraph.split("\n").map((line) => line.trim()).filter(Boolean);
  if (lines.length >= 2 && lines.every((line) => /^[«"“].+[»"”]$/.test(line))) {
    return { kind: "quotes", text: paragraph, lines: lines.map((line) => line.replace(/^[«"“]|[»"”]$/g, "")) };
  }
  for (const item of LABELS) {
    const match = paragraph.match(item.re);
    if (match) {
      const rest = paragraph.slice(match[0].length).trim();
      return { kind: item.kind, label: item.kind === "warn" ? undefined : match[1], text: item.kind === "warn" ? paragraph : rest };
    }
  }
  return { kind: "plain", text: paragraph };
}

function FallbackParagraph({ item }: { item: Labelled }) {
  if (item.kind === "quotes") {
    return (
      <div className="flex flex-col items-start gap-2">
        {item.lines?.map((line, index) => (
          <p key={index} className="max-w-full rounded-2xl rounded-tl-md border border-stone-200 bg-white px-4 py-2.5 text-[16px] font-semibold leading-snug text-slate-800">
            «{line}»
          </p>
        ))}
      </div>
    );
  }
  if (item.kind === "plain") return <p className="whitespace-pre-line text-[16px] leading-[1.7] text-slate-700">{item.text}</p>;
  const styles = {
    key: "border-amber-200 bg-amber-50 text-amber-950",
    say: "border-stone-200 bg-stone-50 text-slate-700 italic",
    tip: "border-emerald-200 bg-emerald-50 text-emerald-950",
    warn: "border-rose-200 bg-rose-50 text-rose-950"
  } as const;
  const emoji = { key: "💡", say: "🗣️", tip: "💡", warn: "⚠️" }[item.kind];
  return (
    <div className={`rounded-2xl border p-4 ${styles[item.kind]}`}>
      {item.label ? (
        <p className="mb-1.5 text-[12.5px] font-black uppercase not-italic tracking-[0.08em] opacity-70">
          {emoji} {item.label}
        </p>
      ) : (
        <span className="mr-1.5" aria-hidden>
          {emoji}
        </span>
      )}
      <p className="whitespace-pre-line text-[16px] leading-[1.65]">{item.text}</p>
    </div>
  );
}

/** Plain text, lightly dressed: emoji headings, labelled paragraphs as callouts, «…» lines as client phrases. */
export function PlainReading({ blocks, emoji }: { blocks: { heading?: string; text: string }[]; emoji: string }) {
  return (
    <div className="oq-read space-y-6">
      {blocks.map((block, index) => (
        <section key={index} className="oq-read__block" style={{ ["--i" as string]: index }}>
          {block.heading ? <Heading block={{ emoji, title: block.heading }} /> : null}
          <div className="space-y-3">
            {block.text
              .split(/\n\s*\n/)
              .map((paragraph) => paragraph.trim())
              .filter(Boolean)
              .map((paragraph, pIndex) => (
                <FallbackParagraph key={pIndex} item={classify(paragraph)} />
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function StepReading({ step }: { step: Pick<LevelStep, "blocks" | "reading" | "emoji"> }) {
  return step.reading?.length ? <ReadingLayout blocks={step.reading} /> : <PlainReading blocks={step.blocks} emoji={step.emoji} />;
}

/** Any free text (catalog field, FAQ answer, material) in the reading style. */
export function SmartReading({ content }: { content: string }) {
  const blocks = smartBlocks(content);
  if (!blocks.length) return null;
  return <ReadingLayout blocks={blocks} />;
}

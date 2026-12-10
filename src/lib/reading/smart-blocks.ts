import type { ReadingBlock } from "@/lib/onboarding-quiz/reading-types";

/**
 * Turns free catalog text (as admins type it in /training/admin) into reading blocks, using only the text itself:
 * labelled paragraphs («Ключевая идея: …») become callouts, «Не путать / Не обещать / Это не …» sentences become warnings,
 * inline «1. … 2. … 3. …» lists become cards, lines of «…» become client-phrase bubbles, «;» / «—» lines become bullets.
 * Anything it does not recognise stays a plain paragraph, so edited content always renders.
 */

const KEY_LABELS = [
  "Ключевая идея",
  "Главный смысл продукта",
  "Главный смысл",
  "Главный эмоциональный результат",
  "Что продаём по смыслу",
  "Для ОП важно понимать",
  "Для ОП важно",
  "Для отдела продаж важно"
];
const SAY_LABELS = ["Как объяснять клиенту", "Короткая формулировка для менеджера", "Что говорить клиенту", "Как объяснять"];
const TIP_LABELS = ["Совет менеджера", "Совет"];

const KEY_EMOJI: Record<string, string> = {
  "Ключевая идея": "🧠",
  "Главный эмоциональный результат": "❤️",
  "Что продаём по смыслу": "🥂"
};

const NUMBER_EMOJI = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"];

const WARN_START = /^(Не путать|Не обещать|Не смешивать|Это не\s|Это другой продукт|Не продавать|Нельзя)/i;
const QUOTED_LINE = /^[«"“„](.+)[»"”]\.?$/;
const DEFINITION = /^([А-ЯЁA-Z0-9][^—:.!?]{1,28}?) — (?!это\b)(.+)$/u;
const BULLET_LINE = /^\s*(?:[—–\-•●▪]\s+)(.+)$/;

function labelOf(line: string, labels: string[]) {
  for (const label of labels) {
    const re = new RegExp(`^${label}\\s*(?:—|:)\\s*`, "i");
    const match = line.match(re);
    if (match) return { label, rest: line.slice(match[0].length) };
  }
  return null;
}

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?…])\s+(?=[«"“]?[А-ЯЁA-Z0-9])/u)
    .map((item) => item.trim())
    .filter(Boolean);
}

/** «1. a 2. b 3. c» inside one paragraph → items; null when it is not a sequential list of 3+. */
export function inlineNumbered(text: string): { lead?: string; items: string[]; note?: string } | null {
  const marks: Array<{ n: number; index: number; len: number }> = [];
  const re = /(^|\s)(\d{1,2})[.)]\s+/g;
  let match: RegExpExecArray | null;
  let expected = 1;
  while ((match = re.exec(text))) {
    const n = Number(match[2]);
    if (n !== expected) continue;
    marks.push({ n, index: match.index + match[1].length, len: match[0].length - match[1].length });
    expected += 1;
  }
  if (marks.length < 3) return null;
  const lead = text.slice(0, marks[0].index).trim() || undefined;
  const items = marks.map((mark, i) => text.slice(mark.index + mark.len, i + 1 < marks.length ? marks[i + 1].index : undefined).trim());
  // A trailing remark after the last item ("… артефакт. На сайте указано …") becomes a note.
  let note: string | undefined;
  const lastSentences = splitSentences(items[items.length - 1]);
  if (lastSentences.length > 1) {
    items[items.length - 1] = lastSentences[0];
    note = lastSentences.slice(1).join(" ");
  }
  return { lead, items, note };
}

/** «Когда клиент говорит: «a», «b», «c».» → lead + phrases. */
function quotedPhrases(text: string): { lead?: string; items: string[]; rest?: string } | null {
  const phrases = [...text.matchAll(/«([^«»]{3,120})»/g)];
  if (phrases.length < 3) return null;
  const first = phrases[0].index ?? 0;
  const last = phrases[phrases.length - 1];
  const between = text.slice(first, (last.index ?? 0) + last[0].length).replace(/«[^«»]*»/g, "");
  if (/[\p{L}]{3,}/u.test(between.replace(/\bили\b|\bи\b/g, ""))) return null;
  const lead = text.slice(0, first).trim() || undefined;
  const rest = text.slice((last.index ?? 0) + last[0].length).replace(/^[.\s]+/, "").trim() || undefined;
  return { lead, items: phrases.map((item) => item[1].trim()), rest };
}

type Para = { lines: string[]; text: string };

function plainOrWarn(text: string, out: ReadingBlock[]) {
  const sentences = splitSentences(text.replace(/\n/g, " "));
  let plain: string[] = [];
  let warn: string[] = [];
  const flushPlain = () => {
    if (plain.length) pushText(out, plain.join(" "));
    plain = [];
  };
  const flushWarn = () => {
    if (warn.length) out.push({ type: "warn", emoji: "⚠️", title: "Не путать и не обещать", items: warn });
    warn = [];
  };
  for (let k = 0; k < sentences.length; k += 1) {
    const sentence = sentences[k];
    // Two+ consecutive "Термин — определение." sentences → compare (2) or a list with bold terms.
    const defs: Array<{ term: string; def: string }> = [];
    for (let j = k; j < sentences.length; j += 1) {
      const match = sentences[j].match(DEFINITION);
      if (!match || WARN_START.test(sentences[j])) break;
      defs.push({ term: match[1].trim(), def: match[2].trim() });
    }
    if (defs.length >= 2) {
      flushPlain();
      flushWarn();
      if (defs.length === 2) out.push({ type: "compare", columns: defs.map((item) => ({ title: item.term, body: item.def })) });
      else out.push({ type: "list", items: defs.map((item) => `**${item.term}** — ${item.def}`) });
      k += defs.length - 1;
      continue;
    }
    if (WARN_START.test(sentence) || /\sне обещать\b/i.test(sentence)) {
      flushPlain();
      warn.push(sentence);
    } else {
      flushWarn();
      plain.push(sentence);
    }
  }
  flushPlain();
  flushWarn();
}

function pushText(out: ReadingBlock[], text: string) {
  const last = out[out.length - 1];
  if (last && last.type === "text" && !last.title) {
    last.body = `${last.body}\n\n${text}`;
    return;
  }
  out.push({ type: "text", body: text });
}

export function smartBlocks(content: string): ReadingBlock[] {
  const paras: Para[] = content
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map((text) => text.trim())
    .filter(Boolean)
    .map((text) => text.replace(/^в одном абзаце$/gim, "").trim())
    .filter(Boolean)
    .map((text) => ({ text, lines: text.split("\n").map((line) => line.trim()).filter(Boolean) }));
  const out: ReadingBlock[] = [];

  for (let i = 0; i < paras.length; i += 1) {
    const { lines, text } = paras[i];
    const first = lines[0];

    // Labelled callouts; an empty label pulls the next paragraph in.
    const key = labelOf(first, KEY_LABELS);
    const say = key ? null : labelOf(first, SAY_LABELS);
    const tip = key || say ? null : labelOf(first, TIP_LABELS);
    const labelled = key ?? say ?? tip;
    if (labelled) {
      let body = [labelled.rest, ...lines.slice(1)].filter(Boolean).join("\n");
      // "Как объяснять клиенту:\nв одном абзаце" — a stage direction, keep it short and take the next paragraph as the speech.
      if ((!body || body.length < 25) && paras[i + 1] && !labelOf(paras[i + 1].lines[0], [...KEY_LABELS, ...SAY_LABELS, ...TIP_LABELS])) {
        body = [body, paras[i + 1].text].filter(Boolean).join("\n\n");
        i += 1;
      }
      if (key) out.push({ type: "key", emoji: KEY_EMOJI[key.label] ?? "💡", title: key.label, body });
      else if (say) out.push({ type: "say", emoji: say.label.startsWith("Короткая") ? "🎤" : "🗣️", title: say.label, body });
      else out.push({ type: "tip", emoji: "💡", title: labelled.label, body });
      continue;
    }

    // Lines that are all client phrases in «».
    if (lines.length >= 2 && lines.every((line) => QUOTED_LINE.test(line))) {
      out.push({ type: "quotes", items: lines.map((line) => line.replace(QUOTED_LINE, "$1")) });
      continue;
    }

    // "1. … 2. … 3. …" in one paragraph.
    const numbered = lines.length === 1 ? inlineNumbered(text) : null;
    if (numbered) {
      if (numbered.lead) pushText(out, numbered.lead);
      out.push({
        type: "cards",
        items: numbered.items,
        emojis: numbered.items.map((_, index) => NUMBER_EMOJI[index] ?? "✨"),
        note: numbered.note
      });
      continue;
    }

    // Line-per-item numbered list.
    if (lines.length >= 3 && lines.every((line, index) => line.startsWith(`${index + 1}.`) || line.startsWith(`${index + 1})`))) {
      out.push({ type: "steps", items: lines.map((line) => line.replace(/^\d+[.)]\s*/, "")) });
      continue;
    }

    // "Когда клиент говорит: «…», «…», «…»."
    const phrases = lines.length === 1 ? quotedPhrases(text) : null;
    if (phrases) {
      out.push({ type: "cards", variant: "quote", lead: phrases.lead, items: phrases.items, emojis: phrases.items.map(() => "💬") });
      if (phrases.rest) plainOrWarn(phrases.rest, out);
      continue;
    }

    // Bullets: "— a" lines, or "a;" lines (optionally under a "…:" lead line).
    const leadLine = lines.length >= 3 && /:$/.test(first) ? first : undefined;
    const body = leadLine ? lines.slice(1) : lines;
    const bulletLike = body.length >= 2 && (body.every((line) => BULLET_LINE.test(line)) || body.filter((line) => /;$/.test(line)).length >= body.length - 1);
    if (bulletLike) {
      out.push({
        type: "list",
        lead: leadLine,
        items: body.map((line) => line.replace(BULLET_LINE, "$1").replace(/[;.]$/, ""))
      });
      continue;
    }

    // A short "…:" line followed by a paragraph of items (e.g. "это очень сильный продукт …:\n\nвызывает удивление;\n…").
    if (lines.length === 1 && /:$/.test(first) && paras[i + 1]) {
      const next = paras[i + 1].lines;
      if (next.length >= 2 && next.filter((line) => /;$/.test(line)).length >= next.length - 1) {
        out.push({ type: "list", lead: first, items: next.map((line) => line.replace(/[;.]$/, "")) });
        i += 1;
        continue;
      }
    }

    plainOrWarn(text, out);
  }
  return out;
}

/** Every piece of text the blocks show (for tests: nothing invented, nothing lost). */
export function smartBlockText(blocks: ReadingBlock[]) {
  return blocks
    .flatMap((block) => [block.title ?? "", block.lead ?? "", block.body ?? "", ...(block.items ?? []), block.note ?? ""])
    .join(" ");
}

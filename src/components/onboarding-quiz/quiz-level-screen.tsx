"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, RotateCcw, Sparkles, XCircle } from "lucide-react";
import { ConfettiBurst, type ConfettiHandle } from "./confetti-burst";
import { StepReading } from "./step-reading";
import { OQ_PAGE, QuizProgressBar, StepDots } from "./ui";
import { api, type LevelResponse, type LevelStep, type OnbProgressView } from "./types";

type StepResult = {
  passed: boolean;
  correct: number;
  total: number;
  results: { questionId: string; isCorrect: boolean }[];
  correctAnswers?: Record<string, string[]>;
  levelCompleted: boolean;
  nextLevelId: string | null;
  progress: OnbProgressView;
};

const PRAISE = ["Отлично!", "Так держать!", "В точку!", "Супер!", "Блестяще!"];

function MediaStrip({ step }: { step: LevelStep }) {
  if (!step.media.length) return null;
  return (
    <div className="mb-6 space-y-3">
      {step.media.map((media, index) =>
        media.kind === "video" ? (
          <div key={index} className="overflow-hidden rounded-2xl bg-slate-900">
            <iframe
              src={media.url}
              title={media.title}
              className="aspect-video w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
            />
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={index} src={media.url} alt={media.title} loading="lazy" className="max-h-80 w-full rounded-2xl bg-white object-contain" />
        )
      )}
    </div>
  );
}

export function QuizLevelScreen({ levelId }: { levelId: string }) {
  const router = useRouter();
  const [data, setData] = useState<LevelResponse | null>(null);
  const [error, setError] = useState("");
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"read" | "quiz">("read");
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [result, setResult] = useState<StepResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const confetti = useRef<ConfettiHandle>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const response = await api<LevelResponse>(`/api/onboarding/level?id=${encodeURIComponent(levelId)}`);
      setData(response);
      const firstOpen = response.level.steps.findIndex((step) => !step.passed);
      setIndex(firstOpen === -1 ? 0 : firstOpen);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось загрузить уровень");
    }
  }, [levelId]);

  useEffect(() => {
    void load();
  }, [load]);

  const goTo = (next: number) => {
    setIndex(next);
    setPhase("read");
    setAnswers({});
    setResult(null);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (error) {
    return (
      <main className={OQ_PAGE}>
        <div className="card p-6">
          <p className="text-sm text-rose-700">{error}</p>
          <Link href="/start" className="mt-4 inline-block text-sm font-bold text-rose-600">
            ← К карте уровней
          </Link>
        </div>
      </main>
    );
  }
  if (!data) return <main className={OQ_PAGE}><div className="card p-8 text-sm text-slate-500">Открываем уровень…</div></main>;

  const { level } = data;
  const step = level.steps[index];
  const stepsView = level.steps.map((item) => ({ id: item.id, passed: item.passed }));
  const levelDone = result?.levelCompleted || level.steps.every((item) => item.passed);
  const allAnswered = step.questions.every((question) => (answers[question.id] ?? []).length > 0);
  const resultsById = new Map(result?.results.map((item) => [item.questionId, item.isCorrect]));
  const shownCorrect = result?.correctAnswers ?? (step.passed ? step.correct : undefined);

  const toggle = (questionId: string, answerId: string, multiple: boolean) => {
    if (result) return;
    setAnswers((current) => {
      const selected = current[questionId] ?? [];
      if (!multiple) return { ...current, [questionId]: [answerId] };
      return {
        ...current,
        [questionId]: selected.includes(answerId) ? selected.filter((id) => id !== answerId) : [...selected, answerId]
      };
    });
  };

  const submit = async () => {
    setSubmitting(true);
    try {
      const response = await api<StepResult>("/api/onboarding/step", {
        method: "POST",
        body: JSON.stringify({
          levelId: level.id,
          stepId: step.id,
          answers: step.questions.map((question) => ({ questionId: question.id, selectedAnswerIds: answers[question.id] ?? [] }))
        })
      });
      setResult(response);
      if (response.passed && step.questions.length === 0 && !response.levelCompleted) {
        setData((current) =>
          current
            ? {
                ...current,
                progress: response.progress,
                level: {
                  ...current.level,
                  steps: current.level.steps.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, passed: true } : itemIndex === index + 1 ? { ...item, open: true } : item
                  )
                }
              }
            : current
        );
        goTo(index + 1);
        return;
      }
      if (response.passed) {
        confetti.current?.fire({ count: response.levelCompleted ? 180 : 60, originY: response.levelCompleted ? 0.4 : 0.7 });
        setData((current) =>
          current
            ? {
                ...current,
                progress: response.progress,
                level: {
                  ...current.level,
                  steps: current.level.steps.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, passed: true, correct: response.correctAnswers } : itemIndex === index + 1 ? { ...item, open: true } : item
                  )
                }
              }
            : current
        );
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось проверить ответы");
    } finally {
      setSubmitting(false);
    }
  };

  const praise = PRAISE[(index + level.index) % PRAISE.length];
  const isLast = index === level.steps.length - 1;

  return (
    <main className={OQ_PAGE}>
      <ConfettiBurst ref={confetti} />
      <div ref={topRef} />
      <div className="mb-5 flex items-center justify-between gap-3">
        <Link href="/start" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-rose-600">
          <ArrowLeft size={16} /> Карта уровней
        </Link>
        <span className="oq-xp">
          <Sparkles size={14} /> {data.progress.xp} XP
        </span>
      </div>

      <section className="card mb-5 p-5 sm:p-6">
        <p className="text-xs font-extrabold uppercase tracking-wide text-rose-600">
          {level.chapter === "products" ? "Продукты" : "CRM и архив"} · уровень {level.index + 1} из {level.total}
        </p>
        <h1 className="mt-1 text-2xl font-black text-slate-950 sm:text-3xl">{level.title}</h1>
        <div className="mt-5">
          <StepDots steps={stepsView} currentIndex={index} />
        </div>
        <div className="mt-4">
          <QuizProgressBar percent={data.progress.percent} label="Общий прогресс онбординга" />
          <p className="mt-1.5 text-xs font-semibold text-slate-500">Общий прогресс: {data.progress.percent}%</p>
        </div>
      </section>

      {levelDone && result?.levelCompleted ? (
        <section className="card oq-toast p-8 text-center">
          <div className="oq-trophy mx-auto grid h-20 w-20 place-items-center rounded-full bg-rose-50 text-4xl">🏅</div>
          <h2 className="mt-4 text-2xl font-black text-slate-950">Уровень пройден!</h2>
          <p className="mx-auto mt-2 max-w-md text-slate-600">
            «{level.title}» — в копилке. +{30 + 10} XP. Дайте знаниям чуть-чуть улечься и вперёд к следующему.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {result.nextLevelId ? (
              <button
                type="button"
                onClick={() => router.push(`/start/level/${encodeURIComponent(result.nextLevelId as string)}`)}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-6 py-3 font-bold text-white hover:bg-rose-700"
              >
                Следующий уровень <ArrowRight size={18} />
              </button>
            ) : (
              <Link href="/start/final" className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 font-bold text-white hover:bg-amber-600">
                К финальному тесту <ArrowRight size={18} />
              </Link>
            )}
            <Link href="/start" className="rounded-xl border border-[var(--line)] px-6 py-3 font-bold text-slate-700 hover:bg-slate-50">
              К карте
            </Link>
          </div>
        </section>
      ) : (
        <section key={`${step.id}-${phase}`} className="card oq-slide-in p-5 sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-2xl">{step.emoji}</span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                Шаг {index + 1} из {level.steps.length}
              </p>
              <h2 className="text-xl font-black text-slate-950">{step.title}</h2>
            </div>
          </div>

          {phase === "read" ? (
            <>
              <MediaStrip step={step.reading?.length ? { ...step, media: step.media.filter((item) => item.kind === "video") } : step} />
              <StepReading step={step} />
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-5">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => goTo(index - 1)}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-rose-600 disabled:opacity-40"
                >
                  <ArrowLeft size={16} /> Назад
                </button>
                {step.passed ? (
                  <button
                    type="button"
                    disabled={isLast}
                    onClick={() => goTo(index + 1)}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 font-bold text-white hover:bg-slate-700 disabled:opacity-40"
                  >
                    Шаг пройден — дальше <ArrowRight size={18} />
                  </button>
                ) : step.questions.length ? (
                  <button
                    type="button"
                    disabled={!step.open}
                    onClick={() => setPhase("quiz")}
                    className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-3 font-bold text-white hover:bg-rose-700 disabled:opacity-40"
                  >
                    Прочитал(а) — к вопросам <ArrowRight size={18} />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!step.open || submitting}
                    onClick={submit}
                    className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-3 font-bold text-white hover:bg-rose-700 disabled:opacity-40"
                  >
                    Понятно, дальше <ArrowRight size={18} />
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <p className="mb-5 text-sm text-slate-500">
                {step.questions.length === 1 ? "Один вопрос" : `${step.questions.length} вопроса`} по этому шагу. Чтобы
                пройти дальше, нужно ответить верно хотя бы на {Math.ceil((step.questions.length * 2) / 3)}.
              </p>
              <div className="space-y-7">
                {step.questions.map((question, qIndex) => {
                  const multiple = question.type === "multiple";
                  const verdict = resultsById.get(question.id);
                  return (
                    <fieldset key={question.id}>
                      <legend className="mb-3 flex items-start gap-2 text-[16px] font-bold leading-6 text-slate-900">
                        <span className="text-rose-500">{qIndex + 1}.</span>
                        <span>
                          {question.text}
                          {multiple ? <span className="ml-2 text-xs font-semibold text-slate-400">(несколько ответов)</span> : null}
                        </span>
                        {verdict === true ? <CheckCircle2 className="ml-auto shrink-0 text-emerald-600" size={22} /> : null}
                        {verdict === false ? <XCircle className="ml-auto shrink-0 text-red-600" size={22} /> : null}
                      </legend>
                      <div className="space-y-2.5">
                        {question.answers.map((answer) => {
                          const selected = (answers[question.id] ?? []).includes(answer.id);
                          const isKey = shownCorrect?.[question.id]?.includes(answer.id);
                          const verdictState =
                            result && selected ? (verdict ? "correct" : "wrong") : result?.passed && isKey ? "correct" : undefined;
                          return (
                            <button
                              key={answer.id}
                              type="button"
                              className="oq-answer"
                              data-selected={selected ? "true" : "false"}
                              data-result={verdictState}
                              disabled={Boolean(result)}
                              onClick={() => toggle(question.id, answer.id, multiple)}
                            >
                              {answer.text}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  );
                })}
              </div>

              {result ? (
                <div
                  className={`oq-toast mt-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5 ${
                    result.passed ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"
                  }`}
                >
                  <div>
                    <p className="text-lg font-black">{result.passed ? `${praise} ${result.correct} из ${result.total}` : `${result.correct} из ${result.total} — чуть-чуть не хватило`}</p>
                    <p className="text-sm opacity-80">
                      {result.passed ? "Шаг засчитан. Правильные ответы подсвечены зелёным." : "Перечитайте шаг — ответ точно там. Попыток сколько угодно."}
                    </p>
                  </div>
                  {result.passed ? (
                    <div className="relative">
                      <span className="oq-xp oq-xp--float absolute -top-8 right-0">+10 XP</span>
                      {isLast ? null : (
                        <button
                          type="button"
                          onClick={() => goTo(index + 1)}
                          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white hover:bg-emerald-700"
                        >
                          Следующий шаг <ArrowRight size={18} />
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => goTo(index)}
                        className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-800 shadow-sm hover:bg-slate-50"
                      >
                        <BookOpen size={16} /> Перечитать
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResult(null);
                          setAnswers({});
                        }}
                        className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-600"
                      >
                        <RotateCcw size={16} /> Ещё раз
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-7 flex items-center justify-between border-t border-[var(--line)] pt-5">
                  <button type="button" onClick={() => setPhase("read")} className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-rose-600">
                    <ArrowLeft size={16} /> К тексту
                  </button>
                  <button
                    type="button"
                    disabled={!allAnswered || submitting}
                    onClick={submit}
                    className="rounded-xl bg-rose-600 px-6 py-3 font-bold text-white hover:bg-rose-700 disabled:opacity-40"
                  >
                    {submitting ? "Проверяем…" : "Проверить"}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </main>
  );
}

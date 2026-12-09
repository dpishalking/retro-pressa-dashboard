"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Hourglass, MessageSquareWarning, RotateCcw, Trophy } from "lucide-react";
import { ConfettiBurst, type ConfettiHandle } from "./confetti-burst";
import { OQ_PAGE, QuizProgressBar } from "./ui";
import { api, type OnbProgressView, type OnbPublicQuestion, type StateResponse } from "./types";

type Exam = { examId: string; passPercent: number; questions: OnbPublicQuestion[] };
type FinalResult = {
  passed: boolean;
  scorePercent: number;
  correct: number;
  total: number;
  passPercent: number;
  wrongQuestionIds: string[];
  progress: OnbProgressView;
};

function AwaitingReview({ name, score }: { name: string; score?: number }) {
  return (
    <section className="card oq-toast p-8 text-center sm:p-12">
      <div className="oq-trophy mx-auto grid h-24 w-24 place-items-center rounded-full bg-amber-50 text-amber-500">
        <Hourglass size={46} />
      </div>
      <h1 className="mt-6 text-3xl font-black text-slate-950">Тест сдан! Ждём РОПа ⏳</h1>
      <p className="mx-auto mt-3 max-w-lg text-base leading-7 text-slate-600">
        {name}, вы прошли все уровни{typeof score === "number" ? ` и набрали ${score}% в финальном тесте` : ""}. Теперь РОП
        посмотрит ваши ответы и подтвердит результат. Как только он это сделает, откроется весь кабинет — просто
        обновите эту страницу.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/start" className="rounded-xl border border-[var(--line)] px-6 py-3 font-bold text-slate-700 hover:bg-slate-50">
          К карте уровней
        </Link>
        <button type="button" onClick={() => window.location.reload()} className="rounded-xl bg-rose-600 px-6 py-3 font-bold text-white hover:bg-rose-700">
          Проверить статус
        </button>
      </div>
    </section>
  );
}

export function QuizFinalScreen() {
  const [state, setState] = useState<StateResponse | null>(null);
  const [exam, setExam] = useState<Exam | null>(null);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [result, setResult] = useState<FinalResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const confetti = useRef<ConfettiHandle>(null);

  useEffect(() => {
    api<StateResponse>("/api/onboarding/state").then(setState).catch((reason: Error) => setError(reason.message));
  }, []);

  const start = async () => {
    setBusy(true);
    setError("");
    try {
      const response = await api<Exam>("/api/onboarding/final", { method: "POST", body: JSON.stringify({ action: "start" }) });
      setExam(response);
      setAnswers({});
      setCurrent(0);
      setResult(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось открыть тест");
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (!exam) return;
    setBusy(true);
    try {
      const response = await api<FinalResult>("/api/onboarding/final", {
        method: "POST",
        body: JSON.stringify({
          action: "submit",
          examId: exam.examId,
          answers: exam.questions.map((question) => ({ questionId: question.id, selectedAnswerIds: answers[question.id] ?? [] }))
        })
      });
      setResult(response);
      setExam(null);
      if (response.passed) confetti.current?.fire({ count: 200, originY: 0.35 });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось отправить тест");
    } finally {
      setBusy(false);
    }
  };

  if (error && !exam) {
    return (
      <main className={OQ_PAGE}>
        <div className="card p-6">
          <p className="text-sm text-rose-700">{error}</p>
          <Link href="/start" className="mt-4 inline-block text-sm font-bold text-rose-600">← К карте уровней</Link>
        </div>
      </main>
    );
  }
  if (!state) return <main className={OQ_PAGE}><div className="card p-8 text-sm text-slate-500">Загружаем…</div></main>;

  const final = (result?.progress ?? state.progress).final;

  return (
    <main className={OQ_PAGE}>
      <ConfettiBurst ref={confetti} />
      <Link href="/start" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-rose-600">
        <ArrowLeft size={16} /> Карта уровней
      </Link>

      {result && result.passed ? (
        <AwaitingReview name={state.user.name} score={result.scorePercent} />
      ) : !exam && final.status === "awaiting_review" ? (
        <AwaitingReview name={state.user.name} score={final.lastScore} />
      ) : !exam && final.status === "approved" ? (
        <section className="card p-8 text-center">
          <Trophy className="mx-auto text-amber-500" size={48} />
          <h1 className="mt-4 text-2xl font-black">Онбординг уже пройден</h1>
          <Link href="/start" className="mt-6 inline-block rounded-xl bg-rose-600 px-6 py-3 font-bold text-white">Открыть кабинет</Link>
        </section>
      ) : !exam && final.status === "locked" ? (
        <section className="card p-8 text-center">
          <h1 className="text-2xl font-black">Финал пока закрыт</h1>
          <p className="mt-2 text-slate-600">Он откроется, когда будут пройдены все уровни.</p>
          <Link href="/start" className="mt-6 inline-block rounded-xl bg-rose-600 px-6 py-3 font-bold text-white">К карте</Link>
        </section>
      ) : !exam ? (
        <section className="card oq-slide-in p-8 sm:p-10">
          <div className="oq-trophy grid h-20 w-20 place-items-center rounded-full bg-amber-100 text-amber-500">
            <Trophy size={42} />
          </div>
          <h1 className="mt-5 text-3xl font-black text-slate-950">Финальный тест</h1>
          {result && !result.passed ? (
            <div className="oq-toast mt-4 rounded-2xl bg-amber-50 p-4 text-amber-900">
              <p className="font-black">
                {result.scorePercent}% ({result.correct} из {result.total}) — нужно {result.passPercent}%.
              </p>
              <p className="text-sm">Совсем рядом! Пробегитесь по уровням на карте и попробуйте снова — вопросы будут другие.</p>
            </div>
          ) : null}
          {final.status === "returned" ? (
            <div className="mt-4 flex gap-3 rounded-2xl bg-violet-50 p-4 text-violet-900">
              <MessageSquareWarning className="shrink-0" size={22} />
              <div>
                <p className="font-black">РОП вернул тест на доработку</p>
                {final.reviewComment ? <p className="mt-1 text-sm">«{final.reviewComment}»</p> : null}
                <p className="mt-1 text-sm">Повторите нужные уровни и пройдите финал ещё раз.</p>
              </div>
            </div>
          ) : null}
          <ul className="mt-5 space-y-2 text-[15px] text-slate-700">
            <li>• {final.questionCount} вопросов по всем продуктам и CRM, по одному на экране</li>
            <li>• Проходной балл — {final.passPercent}%</li>
            <li>• После сдачи результат проверит РОП и откроет доступ к кабинету</li>
          </ul>
          <button
            type="button"
            disabled={busy}
            onClick={start}
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-7 py-3.5 text-base font-black text-white hover:bg-amber-600 disabled:opacity-50"
          >
            {result || final.status === "failed" || final.status === "returned" ? <RotateCcw size={18} /> : null}
            {result || final.status === "failed" || final.status === "returned" ? "Пройти ещё раз" : "Начать финал"}
          </button>
        </section>
      ) : (
        (() => {
          const question = exam.questions[current];
          const multiple = question.type === "multiple";
          const selected = answers[question.id] ?? [];
          const answeredCount = exam.questions.filter((item) => (answers[item.id] ?? []).length).length;
          const last = current === exam.questions.length - 1;
          return (
            <section className="card p-6 sm:p-8">
              <div className="mb-2 flex items-center justify-between text-sm font-bold text-slate-600">
                <span>
                  Вопрос {current + 1} из {exam.questions.length}
                </span>
                <span className="text-rose-600">Отвечено: {answeredCount}</span>
              </div>
              <QuizProgressBar percent={((current + 1) / exam.questions.length) * 100} label="Прогресс финального теста" />
              <div key={question.id} className="oq-slide-in mt-7">
                <h2 className="text-xl font-black leading-8 text-slate-950">
                  {question.text}
                  {multiple ? <span className="ml-2 text-sm font-semibold text-slate-400">(несколько ответов)</span> : null}
                </h2>
                <div className="mt-5 space-y-2.5">
                  {question.answers.map((answer) => (
                    <button
                      key={answer.id}
                      type="button"
                      className="oq-answer"
                      data-selected={selected.includes(answer.id) ? "true" : "false"}
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [question.id]: multiple
                            ? selected.includes(answer.id)
                              ? selected.filter((id) => id !== answer.id)
                              : [...selected, answer.id]
                            : [answer.id]
                        }))
                      }
                    >
                      {answer.text}
                    </button>
                  ))}
                </div>
              </div>
              {error ? <p className="mt-4 text-sm text-rose-700">{error}</p> : null}
              <div className="mt-8 flex items-center justify-between border-t border-[var(--line)] pt-5">
                <button
                  type="button"
                  disabled={current === 0}
                  onClick={() => setCurrent(current - 1)}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-rose-600 disabled:opacity-40"
                >
                  <ArrowLeft size={16} /> Назад
                </button>
                {last ? (
                  <button
                    type="button"
                    disabled={busy || answeredCount < exam.questions.length}
                    onClick={submit}
                    className="rounded-xl bg-amber-500 px-6 py-3 font-black text-white hover:bg-amber-600 disabled:opacity-40"
                  >
                    {busy ? "Проверяем…" : answeredCount < exam.questions.length ? `Осталось ответить: ${exam.questions.length - answeredCount}` : "Сдать тест"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!selected.length}
                    onClick={() => setCurrent(current + 1)}
                    className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-6 py-3 font-bold text-white hover:bg-rose-700 disabled:opacity-40"
                  >
                    Дальше <ArrowRight size={18} />
                  </button>
                )}
              </div>
            </section>
          );
        })()
      )}
    </main>
  );
}

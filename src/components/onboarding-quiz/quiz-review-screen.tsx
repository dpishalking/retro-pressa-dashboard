"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, CheckCircle2, ChevronDown, Undo2, XCircle } from "lucide-react";
import { QuizProgressBar } from "./ui";
import { api } from "./types";
import type { OnbFinalStatus, OnbReview } from "@/lib/onboarding-quiz/types";

type Row = {
  userId: string;
  name: string;
  login: string;
  createdAt: string;
  onboardingPassedAt: string | null;
  percent: number;
  levelsDone: number;
  levelsTotal: number;
  finalStatus: OnbFinalStatus;
  review: OnbReview | null;
  attempt: {
    id: string;
    at: string;
    scorePercent: number;
    correct: number;
    total: number;
    answers: { questionId: string; levelTitle: string; text: string; selected: string[]; correct: string[]; isCorrect: boolean }[];
  } | null;
};

const STATUS: Record<OnbFinalStatus, { label: string; className: string }> = {
  awaiting_review: { label: "Ждёт проверки", className: "bg-amber-100 text-amber-800" },
  returned: { label: "Возвращён на доработку", className: "bg-violet-100 text-violet-800" },
  failed: { label: "Финал не сдан", className: "bg-rose-100 text-rose-700" },
  ready: { label: "Готов к финалу", className: "bg-blue-100 text-blue-700" },
  locked: { label: "Проходит уровни", className: "bg-slate-100 text-slate-600" },
  approved: { label: "Доступ открыт", className: "bg-emerald-100 text-emerald-800" }
};

function formatDate(iso?: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function ReviewCard({ row, onDone }: { row: Row; onDone: () => void }) {
  const [open, setOpen] = useState(row.finalStatus === "awaiting_review");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState<"approve" | "return" | null>(null);
  const [error, setError] = useState("");
  const status = STATUS[row.finalStatus];

  const decide = async (decision: "approve" | "return") => {
    setBusy(decision);
    setError("");
    try {
      await api("/api/onboarding/review", { method: "POST", body: JSON.stringify({ userId: row.userId, decision, comment }) });
      onDone();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось сохранить решение");
    } finally {
      setBusy(null);
    }
  };

  return (
    <article className="card overflow-hidden">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full flex-wrap items-center gap-4 p-5 text-left">
        <div className="min-w-0 flex-1">
          <p className="text-lg font-black text-slate-950">{row.name}</p>
          <p className="text-xs text-slate-500">
            {row.login} · зарегистрирован {formatDate(row.createdAt)}
          </p>
        </div>
        <div className="w-40">
          <p className="mb-1 text-xs font-semibold text-slate-500">
            Уровни {row.levelsDone}/{row.levelsTotal}
          </p>
          <QuizProgressBar percent={row.percent} />
        </div>
        {row.attempt ? <span className="text-sm font-black text-slate-800">Финал: {row.attempt.scorePercent}%</span> : null}
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${status.className}`}>{status.label}</span>
        <ChevronDown size={18} className={`text-slate-400 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? (
        <div className="border-t border-[var(--line)] bg-stone-50/60 p-5">
          {row.attempt ? (
            <>
              <p className="mb-3 text-sm text-slate-600">
                Попытка от {formatDate(row.attempt.at)}: {row.attempt.correct} из {row.attempt.total} верно.
                {row.review?.decidedBy ? ` Решение: ${row.review.decidedBy.name}, ${formatDate(row.review.decidedAt)}.` : ""}
              </p>
              <ol className="space-y-2">
                {row.attempt.answers.map((answer, index) => (
                  <li key={answer.questionId} className="rounded-xl bg-white p-3 text-sm shadow-sm">
                    <div className="flex items-start gap-2">
                      {answer.isCorrect ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" /> : <XCircle size={18} className="mt-0.5 shrink-0 text-red-600" />}
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                          {index + 1}. {answer.levelTitle}
                        </p>
                        <p className="font-semibold text-slate-900">{answer.text}</p>
                        <p className={answer.isCorrect ? "text-emerald-700" : "text-red-700"}>Ответ: {answer.selected.join("; ") || "—"}</p>
                        {!answer.isCorrect ? <p className="text-slate-500">Верно: {answer.correct.join("; ")}</p> : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <p className="text-sm text-slate-500">Финальный тест ещё не сдан.</p>
          )}
          {row.review?.status === "returned" && row.review.comment ? (
            <p className="mt-3 rounded-xl bg-violet-50 p-3 text-sm text-violet-800">Комментарий РОПа: «{row.review.comment}»</p>
          ) : null}
          {row.finalStatus === "awaiting_review" ? (
            <div className="mt-5 space-y-3">
              <textarea
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Комментарий менеджеру (обязателен, если возвращаете на доработку)"
                className="min-h-20 w-full rounded-xl border border-[var(--line)] bg-white p-3 text-sm"
              />
              {error ? <p className="text-sm text-rose-700">{error}</p> : null}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => decide("approve")}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Check size={18} /> {busy === "approve" ? "Сохраняем…" : "Подтвердить и открыть доступ"}
                </button>
                <button
                  type="button"
                  disabled={busy !== null || !comment.trim()}
                  onClick={() => decide("return")}
                  className="inline-flex items-center gap-2 rounded-xl border border-violet-200 bg-white px-5 py-3 font-bold text-violet-700 hover:bg-violet-50 disabled:opacity-50"
                >
                  <Undo2 size={18} /> Вернуть на доработку
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

export function QuizReviewScreen() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api<{ rows: Row[] }>("/api/onboarding/review")
      .then((data) => setRows(data.rows))
      .catch((reason: Error) => setError(reason.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const pending = rows?.filter((row) => row.finalStatus === "awaiting_review").length ?? 0;

  return (
    <main className="mx-auto w-[min(1100px,calc(100%-24px))] py-8">
      <Link href="/start" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-rose-600">
        <ArrowLeft size={16} /> К онбордингу
      </Link>
      <header className="mb-6">
        <p className="text-sm font-extrabold uppercase tracking-wide text-rose-600">Онбординг менеджеров</p>
        <h1 className="text-3xl font-black text-slate-950">Проверка финальных тестов</h1>
        <p className="mt-2 text-slate-600">
          {rows ? (pending ? `Ждут проверки: ${pending}.` : "Новых тестов на проверку нет.") : ""} Доступ к кабинету открывается
          только после вашего подтверждения.
        </p>
      </header>
      {error ? <div className="card p-5 text-sm text-rose-700">{error}</div> : null}
      {!rows && !error ? <div className="card p-6 text-sm text-slate-500">Загружаем…</div> : null}
      {rows && !rows.length ? <div className="card p-6 text-sm text-slate-500">Пока никто из новых менеджеров не начал онбординг.</div> : null}
      <div className="space-y-4">
        {rows?.map((row) => <ReviewCard key={`${row.userId}-${row.finalStatus}`} row={row} onDone={load} />)}
      </div>
    </main>
  );
}


"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, ClipboardCheck, Hourglass, Lock, LogOut, Sparkles, Star, Trophy } from "lucide-react";
import { ConfettiBurst, type ConfettiHandle } from "./confetti-burst";
import { OQ_PAGE, QuizProgressBar } from "./ui";
import { api, type OnbLevelSummary, type StateResponse } from "./types";

/** Gentle S-curve like the 21st.dev Lesson Path. */
const swing = (index: number) => Math.round(Math.sin(index * 0.95) * 100) / 100;

const FINAL_COPY: Record<StateResponse["progress"]["final"]["status"], string> = {
  locked: "Откроется, когда пройдены все уровни",
  ready: "Все уровни пройдены — пора на финал!",
  failed: "Почти! Повторите финальный тест",
  returned: "РОП попросил доработать — загляните",
  awaiting_review: "Тест сдан, ждём проверку РОПа",
  approved: "Онбординг пройден"
};

function LevelNode({
  level,
  index,
  open,
  onToggle
}: {
  level: OnbLevelSummary;
  index: number;
  open: boolean;
  onToggle: () => void;
}) {
  const router = useRouter();
  return (
    <li className="oq-stop" data-state={level.status} style={{ "--x": swing(index) } as CSSProperties}>
      {level.status === "current" ? <span className="oq-flag">Старт</span> : null}
      <button
        type="button"
        className="oq-node"
        data-state={level.status}
        data-kind={level.kind}
        disabled={level.status === "locked"}
        aria-label={`${level.title}: ${level.status === "done" ? "пройден" : level.status === "current" ? "текущий уровень" : "закрыт"}`}
        onClick={onToggle}
      >
        {level.status === "done" ? <Check size={34} strokeWidth={3} /> : level.status === "locked" ? <Lock size={26} /> : <Star size={32} fill="currentColor" />}
      </button>
      <p className="oq-stop__label">{level.title}</p>
      {open && level.status !== "locked" ? (
        <div className="oq-toast card z-10 mt-3 w-64 p-4 text-left shadow-lg">
          <p className="text-sm font-black text-slate-900">{level.title}</p>
          <p className="mt-1 text-xs text-slate-500">
            Шагов: {level.stepsDone} из {level.stepsTotal}
          </p>
          <button
            type="button"
            onClick={() => router.push(`/start/level/${encodeURIComponent(level.id)}`)}
            className="mt-3 w-full rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-700"
          >
            {level.status === "done" ? "Повторить материал" : level.stepsDone ? "Продолжить" : "Начать уровень"}
          </button>
        </div>
      ) : null}
    </li>
  );
}

export function QuizMapScreen() {
  const [data, setData] = useState<StateResponse | null>(null);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const confetti = useRef<ConfettiHandle>(null);

  useEffect(() => {
    api<StateResponse>("/api/onboarding/state")
      .then((response) => {
        setData(response);
        if (response.unlocked) setTimeout(() => confetti.current?.fire({ count: 160 }), 300);
      })
      .catch((reason: Error) => setError(reason.message));
  }, []);

  if (error) return <main className={OQ_PAGE}><div className="card p-6 text-sm text-rose-700">{error}</div></main>;
  if (!data) return <main className={OQ_PAGE}><div className="card p-8 text-sm text-slate-500">Загружаем карту…</div></main>;

  const { progress } = data;
  const isSupervisor = data.user.accessLevel === "admin" || data.user.accessLevel === "rop";
  const doneLevels = progress.levels.filter((level) => level.status === "done").length;
  const productLevels = progress.levels.filter((level) => level.chapter === "products");
  const crmLevels = progress.levels.filter((level) => level.chapter === "crm");
  const finalState = progress.final.status === "locked" ? "locked" : progress.final.status === "approved" ? "done" : "current";

  if (data.unlocked) {
    return (
      <main className={OQ_PAGE}>
        <ConfettiBurst ref={confetti} />
        <section className="card oq-toast overflow-hidden p-8 text-center sm:p-12">
          <div className="oq-trophy mx-auto grid h-24 w-24 place-items-center rounded-full bg-amber-100 text-amber-500">
            <Trophy size={52} />
          </div>
          <h1 className="mt-6 text-3xl font-black text-slate-950 sm:text-4xl">Доступ открыт! 🎉</h1>
          <p className="mx-auto mt-3 max-w-xl text-base leading-7 text-slate-600">
            {data.user.name}, вы прошли все уровни и финальный тест, а РОП подтвердил результат. Теперь вам открыт
            рабочий кабинет: база знаний, материалы, мотивация и личный кабинет.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/hub" className="rounded-xl bg-rose-600 px-6 py-3 text-base font-bold text-white hover:bg-rose-700">
              Перейти в кабинет
            </Link>
            <Link href="/training" className="rounded-xl border border-[var(--line)] bg-white px-6 py-3 text-base font-bold text-slate-700 hover:bg-slate-50">
              Открыть обучение-справочник
            </Link>
          </div>
        </section>
      </main>
    );
  }

  let nodeIndex = 0;
  const renderChapter = (title: string, subtitle: string, levels: OnbLevelSummary[], gradient: string) => (
    <section className="mt-8">
      <div className="oq-chapter shadow-sm" style={{ background: gradient }}>
        <p className="text-xs font-extrabold uppercase tracking-wider opacity-80">{subtitle}</p>
        <h2 className="text-xl font-black">{title}</h2>
        <p className="mt-1 text-sm opacity-90">
          Пройдено {levels.filter((level) => level.status === "done").length} из {levels.length}
        </p>
      </div>
      <ol className="oq-path mt-10">
        {levels.map((level) => (
          <LevelNode
            key={level.id}
            level={level}
            index={nodeIndex++}
            open={openId === level.id}
            onToggle={() => setOpenId(openId === level.id ? null : level.id)}
          />
        ))}
      </ol>
    </section>
  );

  return (
    <main className={OQ_PAGE}>
      <ConfettiBurst ref={confetti} />
      <header className="card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-extrabold uppercase tracking-wide text-rose-600">Онбординг Retro Pressa</p>
            <h1 className="mt-1 text-3xl font-black text-slate-950">Привет, {data.user.name}! 👋</h1>
            <p className="mt-2 max-w-xl text-[15px] leading-6 text-slate-600">
              Проходите уровни по порядку: короткий шаг, пара вопросов — и дальше. В конце финальный тест, после
              проверки РОПа откроется весь кабинет.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="oq-xp">
              <Sparkles size={14} /> {progress.xp} XP
            </span>
            {data.gated ? (
              <button
                type="button"
                onClick={async () => {
                  await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
                  window.location.href = "/";
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:text-rose-600"
              >
                <LogOut size={14} /> Выйти
              </button>
            ) : null}
          </div>
        </div>
        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between text-sm font-bold text-slate-700">
            <span>
              Уровней пройдено: {doneLevels} из {progress.levels.length}
            </span>
            <span className="text-rose-600">{progress.percent}%</span>
          </div>
          <QuizProgressBar percent={progress.percent} />
        </div>
        {isSupervisor ? (
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl bg-violet-50 px-4 py-3 text-sm text-violet-800">
            <span>Вы смотрите онбординг как {data.user.accessLevel === "admin" ? "администратор" : "РОП"}: доступ к кабинету у вас не ограничен.</span>
            <Link href="/start/review" className="inline-flex items-center gap-1 font-bold underline">
              <ClipboardCheck size={15} /> Проверка финальных тестов
            </Link>
            <Link href="/hub" className="inline-flex items-center gap-1 font-bold underline">
              В кабинет →
            </Link>
          </div>
        ) : null}
      </header>

      {crmLevels.length ? (
        <>
          {renderChapter("Наши продукты", "Глава 1", productLevels, "linear-gradient(120deg,#e11d48,#f97316)")}
          {renderChapter("CRM и архив", "Глава 2", crmLevels, "linear-gradient(120deg,#2563eb,#7c3aed)")}
        </>
      ) : (
        renderChapter("Наши продукты", "Уровни", productLevels, "linear-gradient(120deg,#e11d48,#f97316)")
      )}

      <section className="mt-8">
        <div className="oq-path">
          <div className="oq-stop" data-state={finalState}>
            {progress.final.status === "ready" || progress.final.status === "failed" || progress.final.status === "returned" ? (
              <span className="oq-flag">Финал</span>
            ) : null}
            <Link
              href={finalState === "locked" ? "#" : "/start/final"}
              aria-disabled={finalState === "locked"}
              className="oq-node"
              data-state={finalState}
              data-kind="final"
              onClick={(event) => {
                if (finalState === "locked") event.preventDefault();
              }}
            >
              {progress.final.status === "awaiting_review" ? <Hourglass size={30} /> : finalState === "locked" ? <Lock size={26} /> : <Trophy size={32} />}
            </Link>
            <p className="oq-stop__label">Финальный тест</p>
            <p className="mt-1 max-w-[230px] text-center text-xs text-slate-500">{FINAL_COPY[progress.final.status]}</p>
          </div>
        </div>
      </section>
    </main>
  );
}

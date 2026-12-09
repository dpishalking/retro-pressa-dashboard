"use client";

import { Check } from "lucide-react";
import "./onboarding-quiz.css";

export function QuizProgressBar({ percent, label }: { percent: number; label?: string }) {
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div>
      <div
        className="oq-progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-label={label ?? "Прогресс онбординга"}
      >
        <div className="oq-progress__fill" style={{ width: `${Math.max(value, value > 0 ? 4 : 0)}%` }} />
      </div>
    </div>
  );
}

export function StepDots({
  steps,
  currentIndex
}: {
  steps: { id: string; passed: boolean }[];
  currentIndex: number;
}) {
  return (
    <div className="oq-stepper" aria-label="Шаги уровня">
      {steps.map((step, index) => {
        const state = step.passed ? "done" : index === currentIndex ? "current" : "todo";
        return (
          <div key={step.id} className="contents">
            <div className="oq-stepper__dot" data-state={state} aria-current={index === currentIndex ? "step" : undefined}>
              {step.passed ? <Check size={16} strokeWidth={3} /> : index + 1}
            </div>
            {index < steps.length - 1 ? (
              <div className="oq-stepper__bar" data-filled={step.passed ? "true" : "false"}>
                <span />
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function TextBlocks({ blocks }: { blocks: { heading?: string; text: string }[] }) {
  return (
    <div className="space-y-5">
      {blocks.map((block, index) => (
        <section key={index}>
          {block.heading ? <h3 className="mb-2 text-lg font-black text-slate-900">{block.heading}</h3> : null}
          <div className="oq-prose text-[16px] leading-7 text-slate-700">
            {block.text
              .split(/\n\s*\n/)
              .filter(Boolean)
              .map((paragraph, pIndex) => (
                <p key={pIndex} className="whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export const OQ_PAGE = "mx-auto w-[min(880px,calc(100%-24px))] py-6 sm:py-10";

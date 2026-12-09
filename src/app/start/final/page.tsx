import type { Metadata } from "next";
import { QuizFinalScreen } from "@/components/onboarding-quiz/quiz-final-screen";

export const metadata: Metadata = { title: "Финальный тест | Онбординг Retro Pressa" };

export default function OnboardingFinalPage() {
  return <QuizFinalScreen />;
}

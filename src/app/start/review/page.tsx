import type { Metadata } from "next";
import { QuizReviewScreen } from "@/components/onboarding-quiz/quiz-review-screen";

export const metadata: Metadata = { title: "Проверка онбординга | Retro Pressa" };

export default function OnboardingReviewPage() {
  return <QuizReviewScreen />;
}

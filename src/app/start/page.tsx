import type { Metadata } from "next";
import { QuizMapScreen } from "@/components/onboarding-quiz/quiz-map-screen";

export const metadata: Metadata = { title: "Онбординг | Retro Pressa" };

export default function OnboardingQuizPage() {
  return <QuizMapScreen />;
}

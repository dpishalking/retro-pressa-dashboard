import type { Metadata } from "next";
import { QuizLevelScreen } from "@/components/onboarding-quiz/quiz-level-screen";

export const metadata: Metadata = { title: "Уровень | Онбординг Retro Pressa" };

export default async function OnboardingLevelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <QuizLevelScreen levelId={decodeURIComponent(id)} />;
}

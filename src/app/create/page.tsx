import { QuizWizard } from "@/features/onboarding/ui/quiz-wizard";
import { getEditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import { getProductVisualConfig } from "@/features/platform-visual/config";

export const dynamic = "force-dynamic";

export default async function CreatePage({ searchParams }: { searchParams: Promise<{ theme?: string | string[] }> }) {
  const [{ theme }, visualConfig] = await Promise.all([searchParams, getProductVisualConfig()]);
  const selectedTheme = typeof theme === "string" ? getEditorialTheme(theme) : undefined;
  return (
    <QuizWizard
      initialEditorialTheme={selectedTheme?.code}
      visualAppearance={visualConfig.appearance}
      visualCopy={visualConfig.quiz}
    />
  );
}

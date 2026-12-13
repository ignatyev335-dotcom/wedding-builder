import { redirect } from "next/navigation";

import { normalizeTheme } from "@/app/create/draft";

export default async function QuizPage({
  searchParams,
}: { searchParams: Promise<{ theme?: string | string[] }> }) {
  const { theme } = await searchParams;
  redirect(theme ? "/create?theme=" + normalizeTheme(theme) : "/create");
}

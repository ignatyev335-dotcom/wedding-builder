import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { demoCoverPhoto } from "@/features/onboarding/lib/editorial-demo";
import { getEditorialTheme, selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { defaultProductVisualConfig, getProductVisualConfig } from "@/features/platform-visual/config";
import { getCurrentUser } from "@/lib/auth/session";

import { CreateInvitation } from "./create-invitation";
import { normalizeTheme } from "./draft";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Создать приглашение | Пара зовёт",
  robots: { index: false, follow: false },
};

type Query = Promise<{ theme?: string | string[]; resume?: string | string[]; adminPreview?: string }>;

// Pass only preview paths to the picker. The draft must start without a stock photograph.
const previews = Object.fromEntries(selectableEditorialThemes
  .map((item) => [item.slug, demoCoverPhoto(item)]));

export default async function CreatePage({ searchParams }: { searchParams: Query }) {
  const [user, { theme, resume, adminPreview }, visual] = await Promise.all([
    getCurrentUser(), searchParams, getProductVisualConfig().catch(() => defaultProductVisualConfig),
  ]);
  const preview = user?.role === "ADMIN" && typeof adminPreview === "string";
  const requested = typeof theme === "string" ? getEditorialTheme(theme) : undefined;
  const initialTheme = normalizeTheme(theme);
  const archived = requested && requested.slug !== initialTheme ? requested : null;
  if (archived && !preview) {
    redirect("/create?theme=" + initialTheme + (resume === "1" ? "&resume=1" : ""));
  }
  // Carry over intentional edits, not the former assistant's default prompts.
  const defaults = defaultProductVisualConfig.quiz;
  const copy = Object.fromEntries(Object.entries(visual.quiz).filter(([field, value]) =>
    typeof value === "string" && value !== defaults[field as keyof typeof defaults],
  ));
  return (
    <CreateInvitation
      key={(archived?.slug ?? initialTheme) + (preview ? ":preview" : resume === "1" ? ":resume" : "")}
      initialTheme={archived?.slug ?? initialTheme}
      previews={archived ? { ...previews, [archived.slug]: demoCoverPhoto(archived) } : previews}
      signedIn={Boolean(user && user.provider !== "ANONYMOUS")}
      resume={!preview && resume === "1"}
      copy={copy} preview={preview}
    />
  );
}

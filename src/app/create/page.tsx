import { collectionCovers } from "@/features/onboarding/lib/demo-content";
import { publishedCatalogue } from "@/features/admin/server/template-layout";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { isCanvas } from "@/invitations/registry";
import { getEditorialTheme } from "@/features/onboarding/lib/editorial-themes";
import { defaultProductVisualConfig, getProductVisualConfig } from "@/features/platform-visual/config";
import { getCurrentUser } from "@/lib/auth/session";
import { installMetadata } from "@/features/studio/install";

import { CreateInvitation } from "./create-invitation";
import { normalizeTheme } from "./draft";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  ...installMetadata,
  title: "Создать приглашение | Пара зовёт",
  robots: { index: false, follow: false },
};

type Query = Promise<{ theme?: string | string[]; resume?: string | string[]; adminPreview?: string }>;

export default async function CreatePage({ searchParams }: { searchParams: Query }) {
  const [user, { theme, resume, adminPreview }, visual] = await Promise.all([
    getCurrentUser(), searchParams, getProductVisualConfig().catch(() => defaultProductVisualConfig),
  ]);
  const preview = user?.role === "ADMIN" && typeof adminPreview === "string";
  const requested = typeof theme === "string" ? getEditorialTheme(theme) : undefined;
  const covers=collectionCovers(await publishedCatalogue().catch(()=>({})));
  const initialTheme = normalizeTheme(theme);
  if(isCanvas(initialTheme) && !covers[initialTheme]) redirect("/create");
  const archived = requested && requested.slug !== initialTheme ? requested : null;
  if (archived) {
    redirect("/create?theme=" + initialTheme + (resume === "1" ? "&resume=1" : ""));
  }
  // Carry over intentional edits, not the former assistant's default prompts.
  const defaults = defaultProductVisualConfig.quiz;
  const copy = Object.fromEntries(Object.entries(visual.quiz).filter(([field, value]) =>
    typeof value === "string" && value !== defaults[field as keyof typeof defaults],
  ));
  return (
    <CreateInvitation
      key={initialTheme + (preview ? ":preview" : resume === "1" ? ":resume" : "")}
      initialTheme={initialTheme}
      covers={covers}
      signedIn={Boolean(user && user.provider !== "ANONYMOUS")}
      resume={!preview && resume === "1"}
      copy={copy} preview={preview}
    />
  );
}

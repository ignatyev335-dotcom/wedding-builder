import type { Metadata } from "next";

import { demoCoverPhoto } from "@/features/onboarding/lib/editorial-demo";
import { editorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { defaultProductVisualConfig, getProductVisualConfig } from "@/features/platform-visual/config";
import { getCurrentUser } from "@/lib/auth/session";

import { CreateInvitation } from "./create-invitation";
import { normalizeTheme } from "./draft";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Создать приглашение | Vowly",
  robots: { index: false, follow: false },
};

type Query = Promise<{ theme?: string | string[]; resume?: string | string[]; adminPreview?: string }>;

// Pass only preview paths to the picker. The draft must start without a stock photograph.
const previews = Object.fromEntries(editorialThemes.map((item) => [item.slug, demoCoverPhoto(item)]));

export default async function CreatePage({ searchParams }: { searchParams: Query }) {
  const [user, { theme, resume, adminPreview }, visual] = await Promise.all([
    getCurrentUser(), searchParams, getProductVisualConfig().catch(() => defaultProductVisualConfig),
  ]);
  const preview = user?.role === "ADMIN" && typeof adminPreview === "string";
  // Carry over intentional edits, not the former assistant's default prompts.
  const defaults = defaultProductVisualConfig.quiz;
  const copy = Object.fromEntries(Object.entries(visual.quiz).filter(([field, value]) =>
    typeof value === "string" && value !== defaults[field as keyof typeof defaults],
  ));
  return (
    <CreateInvitation
      key={normalizeTheme(theme) + (resume === "1" ? ":resume" : "")}
      initialTheme={normalizeTheme(theme)}
      previews={previews}
      signedIn={Boolean(user && user.provider !== "ANONYMOUS")}
      resume={!preview && resume === "1"}
      copy={copy} preview={preview}
    />
  );
}

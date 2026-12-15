import { redirect } from "next/navigation";

import { defaultProductVisualConfig, getProductVisualConfig } from "@/features/platform-visual/config";
import { studioDestination, type TabParam } from "@/features/studio/sections";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import { makeEditorialDemo } from "@/features/onboarding/lib/editorial-demo";
import { editorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { studioCopy } from "@/features/studio/studio-copy";
import { WeddingStudio } from "@/features/studio/wedding-studio";

// Existing personal links converge on the studio. The platform design tool has
// its own, admin-only preview without reading or writing a couple's draft.
export default async function ConstructorPage({
  searchParams,
}: {
  searchParams: Promise<{ siteId?: TabParam; tab?: TabParam; section?: TabParam; adminPreview?: TabParam }>;
}) {
  const { siteId, tab, section, adminPreview } = await searchParams;
  if (!siteId && adminPreview !== undefined && await getCurrentAdmin()) {
    const config = await getProductVisualConfig().catch(() => defaultProductVisualConfig);
    return <WeddingStudio initialData={makeEditorialDemo(editorialThemes[0])}
      initialTab="publish" copy={studioCopy(config.constructor)} visualPreview />;

  }
  redirect(studioDestination(siteId, tab, section));
}

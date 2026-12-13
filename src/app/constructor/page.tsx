import { Suspense } from "react";
import { redirect } from "next/navigation";

import { getProductVisualConfig } from "@/features/platform-visual/config";
import { studioDestination, type TabParam } from "@/features/studio/sections";
import { getCurrentAdmin } from "@/lib/auth/admin-session";
import ConstructorClient from "./ConstructorClient";

// Existing personal links converge on the studio. The platform design tool has
// its own, admin-only preview without reading or writing a couple's draft.
export default async function ConstructorPage({
  searchParams,
}: {
  searchParams: Promise<{ siteId?: TabParam; tab?: TabParam; adminPreview?: TabParam }>;
}) {
  const { siteId, tab, adminPreview } = await searchParams;
  if (!siteId && adminPreview !== undefined && await getCurrentAdmin()) {
    const config = await getProductVisualConfig();
    return (
      <Suspense fallback={<p role="status">Открываем предпросмотр…</p>}>
        <ConstructorClient visualAppearance={config.appearance} visualCopy={config.constructor}/>
      </Suspense>
    );
  }
  redirect(studioDestination(siteId, tab));
}

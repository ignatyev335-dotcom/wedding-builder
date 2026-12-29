import { memo } from "react";
import { CollectionCard } from "@/invitations/collection-card";
import { useWeddingStore } from "@/features/constructor/model/wedding-store";

export const DesignThumbnail = memo(function DesignThumbnail({slug, miniature}: {slug: string; miniature?: boolean}) {
  const first = useWeddingStore(draft => draft.partnerOneName);
  const second = useWeddingStore(draft => draft.partnerTwoName);
  const date = useWeddingStore(draft => draft.weddingDate);
  return <CollectionCard slug={slug} cover={{ first, second, date }} miniature={miniature}/>;
});

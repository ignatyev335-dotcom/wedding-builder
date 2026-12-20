import { selectableEditorialThemes } from "@/features/onboarding/lib/editorial-themes";
import { fixedSlug } from "@/invitations/registry";

export function designName(code: string) {
  const slug = code === "DUET" ? "in-frame" : fixedSlug(code);
  return selectableEditorialThemes.find(theme => slug ? theme.slug === slug : theme.code === code)?.name;
}

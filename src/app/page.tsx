import type { Metadata } from "next";

import { Landing } from "@/features/landing/landing";
import {
  defaultProductVisualConfig,
  getProductVisualConfig,
} from "@/features/platform-visual/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Свадебное приглашение онлайн | Vowly",
  description: "Примерьте три стиля свадебного приглашения со своими именами. Добавьте программу дня, адрес и анкету для гостей и поделитесь одной ссылкой.",
};

export default async function HomePage() {
  const { appearance, landing, fieldStyles } = await getProductVisualConfig();
  const original = defaultProductVisualConfig.landing;

  // Upgrade the starter copy, never an editor's custom wording.
  const text = (key: Exclude<keyof typeof original, "sections">, replacement: string) =>
    landing[key] === original[key] ? replacement : landing[key];

  return (
    <Landing
      appearance={appearance}
      fieldStyles={fieldStyles}
      landing={{
        ...landing,
        badge: text("badge", "Конструктор свадебных сайтов"),
        title: text("title", "Приглашение на вашу свадьбу"),
        subtitle: text("subtitle", "Впишите имена, выберите стиль и отправьте гостям одну ссылку с программой и анкетой."),
        primaryCta: text("primaryCta", "Создать приглашение"),
        secondaryCta: text("secondaryCta", "Смотреть пример"),
        mockupCouple: text("mockupCouple", "Анна и Михаил"),
        mockupDate: text("mockupDate", "14 августа 2027"),
      }}
    />
  );
}

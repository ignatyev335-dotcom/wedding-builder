import { Directory } from "@/features/planning/directory";
import { CookieBanner } from "@/features/legal/ui/cookie-banner";
import { tools } from "@/features/planning/catalog";

export const metadata = {
  title: "Инструменты для подготовки к свадьбе · Пара зовёт",
  description: "Сравните площадки, спланируйте бюджет, рассадку, банкет и расписание свадьбы. Начните без регистрации, сохраните результаты в личном кабинете.",
  alternates: { canonical: "https://parazovet.ru/tools" },
};

export default function ToolsPage() {
  return <>
    <CookieBanner publication="/tools" title="Инструменты для подготовки к свадьбе"/>
    <Directory items={tools}/>
  </>;
}

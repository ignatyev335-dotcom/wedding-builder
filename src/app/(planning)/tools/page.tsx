import { Directory } from "@/features/planning/directory";
import { tools } from "@/features/planning/catalog";

export const metadata = {
  title: "Инструменты для подготовки к свадьбе · Пара зовёт",
  description: "Рассчитайте бюджет и напитки для банкета, составьте чек-лист дел и подберите палитру свадьбы без регистрации.",
  alternates: { canonical: "https://parazovet.ru/tools" },
};

export default function ToolsPage() {
  return <Directory items={tools}/>;
}

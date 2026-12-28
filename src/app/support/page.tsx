import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { SiteHeader } from "@/features/landing/site-header";
import { SupportForm } from "./support-form";
import s from "./support.module.css";

export const metadata = { title: "Поддержка · Пара зовёт", robots: { index: false } };

const answers = [
  ["Не приходит код", "Проверьте адрес и папку «Спам». Через минуту можно запросить новый код. Вводите код из последнего письма в той же вкладке, где его запросили."],
  ["Не вижу своё приглашение", "Если вы начали без входа, откройте кабинет в том же браузере и на том же устройстве. Если уже входили, выберите тот же способ: почту или Яндекс ID."],
  ["Гости видят старую картинку", "Сначала откройте саму ссылку и проверьте обложку. Если там всё верно, старый снимок мог сохраниться в самом мессенджере. Это не меняет приглашение."],
];

export default function Support() {
  return <div className={s.page}>
    <SiteHeader compact />
    <main>
      <section>
        <h1>Чем <em>помочь?</em></h1>
        <p>Напишите, на каком шаге возникла проблема и что вы видите на экране. Ответ придёт на почту.</p>
        <div className={s.answers}>
          <h2>Частые вопросы</h2>
          {answers.map(([question, answer]) => <details key={question}>
            <summary>{question}<ChevronDown size={18} aria-hidden /></summary>
            <p>{answer}</p>
          </details>)}
        </div>
      </section>
      <SupportForm />
    </main>
    <footer><Link href="/">На главную</Link><Link href="/login">Войти</Link></footer>
  </div>;
}

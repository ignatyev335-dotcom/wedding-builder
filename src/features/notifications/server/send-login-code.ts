import { postboxSender, postboxTransport } from "@/features/notifications/server/postbox";

export async function sendLoginCodeMessage(
  credentials: Parameters<typeof postboxTransport>[0], email: string, code: string,
) {
  const info = await postboxTransport(credentials).sendMail({
    from: { name: "Пара зовёт", address: postboxSender },
    to: email,
    subject: "Код для входа в Пара зовёт",
    text: `Ваш код для входа на parazovet.ru: ${code}\n\nОн действует 10 минут. Никому не сообщайте код. Если вы не запрашивали его, просто проигнорируйте письмо.`,
    html: `<div lang="ru" style="background:#f7f5f0;padding:24px 12px;color:#21392f;font:16px/1.5 Arial,sans-serif">
      <div style="max-width:440px;margin:auto;background:#fff;border-radius:20px;padding:24px">
        <strong style="font:italic 26px Georgia,serif">Пара зовёт</strong>
        <p>Введите этот код на parazovet.ru</p>
        <div style="font-size:34px;font-weight:bold;letter-spacing:5px">${code}</div>
        <p>Код действует 10 минут. Никому его не сообщайте.</p>
        <p style="font-size:14px;color:#58685f">Не запрашивали код? Просто проигнорируйте письмо.</p>
      </div></div>`,
  });
  if (!info.accepted.length) throw new Error("Mail rejected");
}

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { postboxSender, postboxTransport } from "@/features/notifications/server/postbox";

export async function sendLoginCodeMessage(
  credentials: Parameters<typeof postboxTransport>[0], email: string, code: string,
) {
  const mark = await readFile(join(process.cwd(), "public", "studio-180.png")).catch(() => null);
  const info = await postboxTransport(credentials).sendMail({
    from: { name: "Пара зовёт", address: postboxSender },
    to: email,
    subject: "Код для входа в «Пара зовёт»",
    attachments: mark ? [{ filename: "para-zovet.png", content: mark, contentType: "image/png",
      contentDisposition: "inline", cid: "mark@parazovet.ru" }] : [],
    text: `Ваш код для входа на parazovet.ru: ${code}\n\nОн действует 10 минут. Никому не сообщайте код. Если вы не запрашивали его, просто проигнорируйте письмо.`,
    html: `<div lang="ru" style="background:#faf8f5;padding:24px 12px;color:#2c2127;font:16px/1.5 Arial,sans-serif">
      <div style="max-width:440px;margin:auto;background:#fff;border-radius:20px;padding:24px">
        ${mark ? '<img src="cid:mark@parazovet.ru" alt="" width="42" height="42" style="vertical-align:middle;border-radius:11px;margin-right:8px">' : ""}
        <strong style="vertical-align:middle;font-size:25px;letter-spacing:-1px">пара зовёт</strong>
        <p style="margin:26px 0 12px">Ваш код для входа на parazovet.ru</p>
        <div style="padding:14px 0;border-radius:12px;background:#f6e8eb;color:#771931;text-align:center;font-size:32px;font-weight:bold;letter-spacing:5px">${code}</div>
        <p>Код действует 10 минут. Не сообщайте его никому, даже поддержке.</p>
        <p style="font-size:14px;color:#72636a;margin-bottom:0">Если вы не запрашивали код, просто удалите письмо.</p>
      </div></div>`,
  });
  if (!info.accepted.length) throw new Error("Mail rejected");
}

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { getCurrentAdmin } from "@/lib/auth/admin-session";

const max = 4 * 1024 * 1024;
const fail = (error:string,status:number)=>Response.json({error},{status});

export async function POST(request:Request) {
  if (!await getCurrentAdmin() || request.headers.get("sec-fetch-site")==="cross-site")
    return fail("Нужен вход в админку.",403);
  if (!["image/png","image/webp"].includes(request.headers.get("content-type")??""))
    return fail("Выберите PNG или WebP.",415);
  if (Number(request.headers.get("content-length"))>max) return fail("Лимит файла: 4 МБ.",413);
  const bytes = Buffer.from(await request.arrayBuffer());
  if (bytes.length>max) return fail("Лимит файла: 4 МБ.",413);
  let output:Buffer;
  try {
    const source=sharp(bytes,{limitInputPixels:24000000});
    const info=await source.metadata();
    if (!["png","webp"].includes(info.format) || (info.pages??1)>1) return fail("Нужно статичное изображение PNG или WebP.",400);
    output=await source.rotate().resize(2200,2200,{fit:"inside",withoutEnlargement:true})
      .webp({quality:92,alphaQuality:100}).toBuffer();
  } catch {
    return fail("Не удалось прочитать изображение. Проверьте формат и размер (до 24 Мп).",400);
  }
  if(output.length>max) return fail("Уменьшите разрешение декора до 4 МБ.",413);
  const dir=path.join(process.cwd(),"public","uploads","admin");
  const filename="decor-"+randomUUID()+".webp";
  await mkdir(dir,{recursive:true});
  await writeFile(path.join(dir,filename),output,{flag:"wx"});
  return Response.json({url:"/uploads/admin/"+filename});
}

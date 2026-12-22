import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { imageSize } from "image-size";
import { getCurrentAdmin } from "@/lib/auth/admin-session";

const max = 4 * 1024 * 1024;
const fail = (error:string,status:number)=>Response.json({error},{status});

export async function POST(request:Request) {
  if (!await getCurrentAdmin() || request.headers.get("sec-fetch-site")==="cross-site")
    return fail("Нужен вход в админку.",403);
  const mime=request.headers.get("content-type");
  if (mime!=="image/png" && mime!=="image/webp")
    return fail("Выберите PNG или WebP.",415);
  if (Number(request.headers.get("content-length"))>max) return fail("Лимит файла: 4 МБ.",413);
  const bytes = Buffer.from(await request.arrayBuffer());
  if (bytes.length>max) return fail("Лимит файла: 4 МБ.",413);
  const format=mime==="image/png"?"png":"webp";
  try {
    const {type,width,height}=imageSize(bytes);
    if(type!==format || !width || !height || Math.max(width,height)>2200)
      return fail("Нужен PNG или WebP до 2200 пикселей.",400);
    if(format==="webp" ? bytes.readUInt32LE(4)!==bytes.length-8 :
        bytes.subarray(-8).toString("hex")!=="49454e44ae426082")
      return fail("Повреждённое изображение.",400);
  } catch {
    return fail("Не удалось прочитать изображение.",400);
  }
  const dir=path.join(process.cwd(),"public","uploads","admin");
  const filename="decor-"+randomUUID()+"."+format;
  await mkdir(dir,{recursive:true});
  await writeFile(path.join(dir,filename),bytes,{flag:"wx"});
  return Response.json({url:"/uploads/admin/"+filename});
}

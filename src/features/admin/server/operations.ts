"use server";

import { revalidatePath } from "next/cache";
import {getCurrentAdmin} from "@/lib/auth/admin-session";
import {prisma} from "@/lib/prisma";
import {areas,isState,statuses} from "../lib/operations";

const stamp=new Intl.DateTimeFormat("ru-RU",{dateStyle:"short",timeStyle:"medium",timeZone:"Europe/Moscow"});

export async function events(page=0,section="",q="",from="",to="",system=""){
  if(!await getCurrentAdmin())throw Error("Forbidden");
  if(!Number.isInteger(page)||page<0||page>100000||[from,to].some(v=>v&&!/^\d{4}-\d{2}-\d{2}$/.test(v))
    ||(from&&to&&to<from)|| (section && !Object.hasOwn(areas,section))) throw Error("Invalid filters");
  const search={contains:q.trim().slice(0,120).replace(/[\\%_]/g,"\\$&"),mode:"insensitive" as const};
  const logs=await prisma.adminAuditLog.findMany({
    where:{
      targetType:section||{in:Object.keys(areas)},
      NOT:["user.plan","promo","monetization.","settings.","email_template.","cms.","track.","theme.","font.","media."].map(prefix=>({action:{startsWith:prefix}})),
      actorId:system==="auto"?null:system==="person"?{not:null}:undefined,
      createdAt:{gte:from?new Date(from+"T00:00:00+03:00"):undefined,lt:to?new Date(Date.parse(to+"T00:00:00+03:00")+86400000):undefined},
      OR:search.contains?[{actorEmail:search},{description:search},{action:search},{targetId:search}]:undefined,
    },
    orderBy:[{createdAt:"desc"},{id:"desc"}],take:51,skip:page*50,
    select:{id:true,actorEmail:true,description:true,action:true,createdAt:true,targetId:true,targetType:true},
  });
  return {more:logs.length>50,rows:logs.slice(0,50).map(log=>({
    id:log.id,actor:log.actorEmail||"Система",date:stamp.format(log.createdAt),section:areas[log.targetType as keyof typeof areas],
    action:log.action,description:log.description||"Изменение в панели",
    object:log.targetType==="WeddingSite"||log.targetType==="Support"?log.targetId?.slice(-8):log.targetType==="Template"?log.targetId:null,
  }))};
}

export async function moveTicket(form:FormData){
  const actor=await getCurrentAdmin();
  const id=String(form.get("id")),next=String(form.get("state"));
  if(!actor || !isState(next) || !/^[a-zA-Z0-9_-]{1,80}$/.test(id))throw Error("Invalid ticket");
  await prisma.$transaction(async tx=>{
    const row=await tx.adminAuditLog.findFirst({where:{id,targetType:"Support",action:"support.new"}});
    if(!row?.targetId)return;
    const previous=await tx.adminAuditLog.findFirst({where:{targetType:"Support",targetId:row.targetId},orderBy:[{createdAt:"desc"},{id:"desc"}]});
    const state=previous?.action.split(".")[1]||"new";
    if(!isState(state)||state===next||previous?.id!==form.get("version"))return;
    await tx.adminAuditLog.create({data:{actorId:actor.id,actorEmail:actor.email,targetType:"Support",targetId:row.targetId,
      action:"support."+next,description:statuses[state]+" → "+statuses[next]}});
  },{isolationLevel:"Serializable"});
  revalidatePath("/admin/dashboard");
}

import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { isolatedDatabase } from "./helpers/isolated-postgres.mjs";

const tasks = globalThis.telegramTasks = [];
const mocks = new Map([
  ["@/lib/prisma", "export const prisma=globalThis.telegramDB"],
  ["next/server", "export const NextResponse=Response, after=fn=>globalThis.telegramTasks.push(fn)"],
  ["next/headers", "export const cookies=()=>({})"],
  ["@/lib/auth/admin-session", "export const getCurrentAdmin=()=>globalThis.telegramActor"],
  ["@/lib/auth/session", "export const getCurrentUser=()=>globalThis.telegramOwner, isSiteOwnerOrAdmin=()=>true, setSessionCookie=()=>{}"],
]);
registerHooks({resolve(s,context,next) {
  if (mocks.has(s)) return {shortCircuit:true,url:"data:text/javascript,"+encodeURIComponent(mocks.get(s))};
  if (s.startsWith("@/")) return {shortCircuit:true,url:new URL("../src/"+s.slice(2)+".ts",import.meta.url).href};
  if (s==="./audit-log" || s==="./creation-limit") return next(s+".ts",context);
  return next(s,context);
}});

test("Telegram: private service chat and owner chat never share an audience", {
  skip: !process.env.VOWLY_TEST_PG_BIN && "Requires an isolated PostgreSQL cluster",
}, async t=>{
  const db=globalThis.telegramDB=isolatedDatabase(t);
  const admin={id:"vowly-admin",email:"admin@example.test"};
  const user=globalThis.telegramOwner=await db.user.create({data:{}});
  for (const key of Object.keys(process.env)) if (key.includes("TELEGRAM")) delete process.env[key];
  Object.assign(process.env,{AUTH_SECRET:crypto.randomUUID(),ADMIN_PASSWORD:crypto.randomUUID(),ADMIN_EMAIL:admin.email,
    AUTH_URL:"https://example.test",TELEGRAM_BOT_TOKEN:"123456:"+crypto.randomUUID(),
    TELEGRAM_COUPLES_ENABLED:"yes",TELEGRAM_WEBHOOK_SECRET:crypto.randomUUID(),NEXT_PUBLIC_TELEGRAM_BOT_USERNAME:"local_bot"});
  const messages=[];
  globalThis.fetch=async (url,options)=>{
    assert.ok(url.endsWith("/sendMessage"));
    const body=JSON.parse(options.body);
    if(body.chat_id==="222000111" && body.text.includes("Получен ответ")) return Response.json({ok:false},{status:403});
    messages.push(body);
    return Response.json({ok:true,result:true});
  };
  const make=await import("@/app/api/wedding-sites/route");
  const status=await import("@/app/api/wedding-sites/[siteId]/route");
  const api=await import("@/app/api/admin/telegram/route");
  const owner=await import("@/app/api/wedding-sites/[siteId]/telegram/route");
  const hook=await import("@/app/api/telegram/webhook/route");
  const {notifyHost}=await import("@/app/api/guests/_lib/access");
  const req=(data,headers={})=>new Request(process.env.AUTH_URL,{method:"POST",
    headers:{"content-type":"application/json",...headers},body:JSON.stringify(data)});
  const action=action=>api.POST(req({action}));
  const flush=async()=>{while(tasks.length)await tasks.shift()()};
  const start=(url,chat,secret=process.env.TELEGRAM_WEBHOOK_SECRET,type="private")=>hook.POST(req({
    message:{chat:{id:chat,type},from:{id:chat},text:"/start "+new URL(url).searchParams.get("start")},
  },{"x-telegram-bot-api-secret-token":secret}));
  const state=async()=> (await (await api.GET()).json()).state;
  assert.equal((await action("link")).status,403);
  globalThis.telegramActor=admin;
  const link=async()=> (await (await action("link")).json()).botUrl;
  const old=await link(),fresh=await link();
  assert.match(fresh,/^https:\/\/t\.me\/local_bot\?start=admin_[\w-]{32}$/);
  assert.equal((await start(fresh,111000123,"bad")).status,401);
  await start(old,111000123);
  await start(fresh,111000123,undefined,"group");
  assert.equal((await state()).adminConnected,false);
  await start(fresh,111000123);
  await start(fresh,333000123);
  assert.equal((await state()).adminConnected,true);
  assert.equal((await action("test")).status,200);
  assert.equal(messages.at(-1).chat_id,"111000123");
  assert.ok(!JSON.stringify([await state(),await db.systemSetting.findMany(),await db.adminAuditLog.findMany()]).includes("111000123"));
  messages.length=0;
  const post=await make.POST(req({partnerOneName:"Иван",partnerTwoName:"Варвара",weddingDate:"2030-07-14",
    ceremonyTime:"15:30",theme:"EDITORIAL",modules:[],acceptedTerms:true,templateStyle:"alyy-platok"}));
  assert.equal(post.status,201);
  const {id}=await post.json(), params={params:Promise.resolve({siteId:id})};
  assert.equal(messages.length,0);
  await flush();
  assert.match(messages[0].text,/черновик/i);
  for (let i=0;i<2;i++) {
    assert.equal((await status.PATCH(req({status:"PUBLISHED"}),params)).status,200);
    await flush();
  }
  assert.equal(messages.length,2);
  assert.match(messages[1].text,/опубликован/i);
  globalThis.telegramOwner={id:"outsider"};
  assert.equal((await owner.POST(req({}),params)).status,403);
  globalThis.telegramOwner=user;
  const siteLink=async()=> (await (await owner.POST(req({}),params)).json()).botUrl;
  const cancelledForCouple=await siteLink();
  assert.equal((await action("disableCouples")).status,200);
  assert.equal((await owner.POST(req({}),params)).status,503);
  assert.equal((await action("test")).status,200);
  assert.equal((await action("enableCouples")).status,200);
  await start(cancelledForCouple,444000111);
  assert.equal((await (await owner.GET(req({}),params)).json()).connected,false);
  const first=await siteLink(),second=await siteLink();
  assert.equal(second.includes(id),false);
  await start(first,444000111);
  assert.equal((await (await owner.GET(req({}),params)).json()).connected,false);
  await start(second,222000111);
  assert.equal((await (await owner.GET(req({}),params)).json()).connected,true);
  assert.equal(messages.at(-1).chat_id,"222000111");
  const site=await db.weddingSite.findUnique({where:{id},include:{user:true}});
  await notifyHost(site,{name:"Гость",status:"YES"});
  await flush();
  assert.equal(messages.at(-1).chat_id,"111000123");
  assert.match(messages.at(-1).text,/не удалось/i);
  assert.ok(!JSON.stringify(messages).includes("Варвара"));
  assert.equal((await action("unlink")).status,200);
  assert.equal((await state()).adminConnected,false);
  assert.equal((await (await owner.GET(req({}),params)).json()).connected,true);
  assert.equal((await owner.DELETE(req({}),params)).status,200);
  assert.equal((await (await owner.GET(req({}),params)).json()).connected,false);
  const cancelled=await link();
  await action("unlink");
  await start(cancelled,111000123);
  assert.equal((await state()).adminConnected,false);
  const expired=await link();
  t.mock.timers.enable({apis:["Date"],now:Date.now()+11*60*1000});
  await start(expired,111000123);
  assert.equal((await state()).adminConnected,false);
});

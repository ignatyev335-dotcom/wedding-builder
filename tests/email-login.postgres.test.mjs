import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { isolatedDatabase } from "./helpers/isolated-postgres.mjs";

const mocks = new Map([
  ["@/lib/prisma", "export const prisma=globalThis.mailDB"],
  ["next/server", "export const NextResponse=Response, after=fn=>globalThis.adminNotice=fn"],
  ["next/headers", "export const cookies=()=>({})"],
  ["nodemailer", "export default {createTransport:options=>globalThis.fakeSMTP(options)}"],
  ["@/lib/auth/admin-session", "export const getCurrentAdmin=()=>globalThis.mailAdmin,clearAdminSessionCookie=()=>{},setAdminSessionCookie=()=>{}"],
  ["@/lib/auth/session", `export const getCurrentUser=()=>globalThis.mailOwner,getRequestSession=()=>globalThis.mailOwner,
    setSessionCookie=(res,id)=>res.headers.set("x-test-session",id)`],
]);
registerHooks({resolve(s,context,next) {
  if (mocks.has(s)) return {shortCircuit:true,url:"data:text/javascript,"+encodeURIComponent(mocks.get(s))};
  if (s.startsWith("@/")) return {shortCircuit:true,url:new URL("../src/"+s.slice(2)+".ts",import.meta.url).href};
  if (s.startsWith("./") && !s.includes(".ts") && context.parentURL?.includes("/src/")) return next(s+".ts",context);
  return next(s,context);
}});

test("email codes: configured SMTP, consent, transfer, replay, expiry, provider isolation and hard budget", {
  skip: !process.env.VOWLY_TEST_PG_BIN && "Requires an isolated PostgreSQL cluster",
}, async t=>{
  const db=globalThis.mailDB=isolatedDatabase(t);
  Object.assign(process.env,{AUTH_SECRET:crypto.randomUUID(),ADMIN_EMAIL:"operator@example.test"});
  delete process.env.POSTBOX_CREDENTIALS;
  const sent=[];
  const credentials={keyId:"a".repeat(20),secret:crypto.randomUUID()};
  let reject=false;
  globalThis.fakeSMTP=options=>({
    async verify(){if(options.auth.pass!==credentials.secret)throw Error("rejected");return true},
    async sendMail(mail){
      assert.equal(options.secure,true);
      assert.equal(options.port,465);
      assert.equal(options.host,"postbox.cloud.yandex.net");
      assert.deepEqual(options.auth,{user:credentials.keyId,pass:credentials.secret});
      if(reject) throw Error(credentials.secret);
      sent.push(mail);
      return {accepted:[mail.to]};
    },
  });
  const request=await import("@/app/api/auth/request-code/route");
  const verify=await import("@/app/api/auth/verify-code/route");
  const post=(route,data,headers={})=>route.POST(new Request("https://example.test/",{
    method:"POST",headers:{"content-type":"application/json",...headers},body:JSON.stringify(data),
  }));
  const identity="pair@example.test";
  const send=(email=identity)=>post(request,{identity:email});
  const readCode=()=>sent.at(-1).text.match(/\b\d{6}\b/)[0];
  const check=(challenge,code,email=identity,extra={})=>post(verify,{identity:email,challenge,code,...extra});
  assert.equal((await send()).status,503);
  const admin=await import("@/app/api/admin/postbox/route");
  assert.equal((await post(admin,credentials)).status,403);
  globalThis.mailAdmin={id:"owner",email:process.env.ADMIN_EMAIL};
  assert.equal((await post(admin,credentials,{"sec-fetch-site":"cross-site"})).status,403);
  assert.equal((await post(admin,credentials)).status,200);
  assert.equal((await post(admin,{...credentials,secret:"X".repeat(32)})).status,422);
  assert.ok(!JSON.stringify([await db.systemSetting.findMany(),await db.adminAuditLog.findMany()]).includes(credentials.secret));
  assert.equal((await post(request,{identity},{"sec-fetch-site":"cross-site"})).status,400);
  assert.equal((await send("bad@example.test,other@example.test")).status,400);
  const password=await import("@/app/api/auth/password/route");
  assert.equal((await post(password,{identity,mode:"register",acceptedTerms:true,password:"test-password"})).status,409);
  const owner=globalThis.mailOwner=await db.user.create({data:{}});
  const site=await db.weddingSite.create({data:{slug:"test-draft",userId:owner.id}});
  const batch=await Promise.all([send(" PAIR@example.test "),send()]);
  assert.deepEqual(batch.map(r=>r.status).sort(),[200,429]);
  assert.equal(sent.length,1);
  const payload=await batch.find(r=>r.ok).json(), code=readCode();
  assert.ok(!("code" in payload || "devCode" in payload));
  assert.ok(sent[0].html.includes(code));
  assert.match(sent[0].html, /src="cid:mark@parazovet.ru"/);
  assert.equal(sent[0].attachments[0].cid, "mark@parazovet.ru");
  assert.ok(sent[0].attachments[0].content.length > 500);
  assert.equal(sent[0].to,identity);
  assert.equal(await db.user.count(),1);
  const draft=()=>db.weddingSite.findUnique({where:{id:site.id}});
  const challenge=payload.challenge;
  assert.equal((await check(challenge,code,"different@example.test")).status,401);
  const pending=await check(challenge,code);
  assert.equal(pending.headers.get("x-test-session"),null);
  const {ticket}=await pending.json();
  assert.ok(ticket);
  assert.equal((await check(challenge,code)).status,401);
  assert.equal((await post(verify,{identity,challenge,ticket})).status,400);
  assert.equal((await draft()).userId,owner.id);
  const accept=()=>post(verify,{identity,challenge,ticket,acceptedTerms:true});
  const replies=await Promise.all([accept(),accept()]);
  assert.deepEqual(replies.map(r=>r.status).sort(),[200,401]);
  const account=await db.user.findUnique({where:{email:identity}});
  assert.equal(account.provider,"EMAIL");
  assert.equal(account.role,"USER");
  assert.ok(account.emailVerified);
  assert.equal(account.passwordHash,null);
  assert.equal(replies.find(r=>r.ok).headers.get("x-test-session"),account.id);
  assert.equal((await draft()).userId,account.id);
  assert.equal((await send()).status,429);
  globalThis.mailOwner=null;
  const age=()=>db.loginCode.updateMany({data:{createdAt:new Date(Date.now()-65_000)}});
  await age();
  const next=await (await send()).json();
  assert.equal((await check(next.challenge,readCode())).headers.get("x-test-session"),account.id);
  await age();
  const bad=await (await send()).json(), original=readCode();
  const wrong=original==="123456"?"123455":"123456";
  for(const r of await Promise.all(Array.from({length:5},()=>check(bad.challenge,wrong))))assert.equal(r.status,401);
  assert.equal((await check(bad.challenge,original)).status,401);
  await age();
  const old=await (await send()).json(),oldCode=readCode();
  await age();
  const fresh=await (await send()).json();
  assert.equal((await check(old.challenge,oldCode)).status,401);
  await db.loginCode.updateMany({data:{expiresAt:new Date(0)}});
  assert.equal((await check(fresh.challenge,readCode())).status,401);
  for (const [email,fields] of [["ya@example.test",{provider:"YANDEX"}],["priv@example.test",{role:"ADMIN"}],
    ["legacy@example.test",{passwordHash:"legacy"}],[process.env.ADMIN_EMAIL,null]]) {
    if(fields) await db.user.create({data:{provider:"EMAIL",email,...fields}});
    const result=await (await send(email)).json();
    const res=await check(result.challenge,readCode(),email);
    assert.equal(res.status,409);
    assert.equal(res.headers.get("x-test-session"),null);
  }
  reject=true;
  const failed=await send("error@example.test");
  assert.equal(failed.status,503);
  assert.ok(!(await failed.text()).includes(credentials.secret));
  assert.equal(await db.user.count(),5);
  const {postboxStatus}=await import("@/features/notifications/server/postbox");
  assert.equal((await postboxStatus()).used,10);
  await db.loginCode.createMany({data:Array.from({length:1789},(_,i)=>({
    id:"mail:"+i, codeHash:"",expiresAt:new Date(0),
  }))});
  reject=false;
  const last=await Promise.all([send("one@example.test"),send("two@example.test")]);
  assert.deepEqual(last.map(r=>r.status).sort(),[200,429]);
  assert.equal((await postboxStatus()).used,1800);
  assert.equal(sent.length,10);
  const support=await import("@/app/api/support/route");
  const body={email:identity,topic:"login",message:"Не получается войти в кабинет.",consent:true};
  const help=(data={},headers={})=>post(support,{...body,...data},headers);
  delete process.env.ADMIN_YANDEX_LINK_ID;
  delete process.env.ADMIN_PASSWORD;
  assert.equal((await help()).status,503);
  process.env.ADMIN_PASSWORD=crypto.randomUUID();
  assert.equal((await help()).status,429);
  assert.equal(sent.length,10);
  await db.loginCode.deleteMany();
  assert.equal((await help({to:"victim@example.test"})).status,400);
  assert.equal((await help({email:"ab@example.test\r\nBcc:x@example.test"})).status,400);
  assert.equal((await help({consent:false})).status,400);
  assert.equal((await help({},{"sec-fetch-site":"cross-site"})).status,400);
  assert.equal((await help({},{"content-length":"123456"})).status,413);
  const adminUser=await db.user.create({data:{email:"admin@example.test",provider:"YANDEX"}});
  const link=await db.account.create({data:{userId:adminUser.id,type:"oauth",provider:"yandex",providerAccountId:"123"}});
  process.env.ADMIN_YANDEX_LINK_ID=link.id;
  const repliesHelp=await Promise.all([help(),help()]);
  assert.deepEqual(repliesHelp.map(r=>r.status).sort(),[200,429]);
  assert.equal(sent.at(-1).to,adminUser.email);
  assert.equal(sent.at(-1).replyTo,identity);
  assert.ok(!JSON.stringify(await db.loginCode.findMany()).includes(identity));
  assert.equal((await postboxStatus()).used,1);
  assert.equal((await postboxStatus()).support,1);
  const receipts=await db.adminAuditLog.findMany({where:{action:"support.new"}});
  assert.equal(receipts.length,1);
  assert.match(receipts[0].targetId,/^[A-F0-9]{8}$/);
  assert.ok(!JSON.stringify(receipts).includes(identity));
  assert.ok(!JSON.stringify(receipts).includes(body.message));
  assert.equal((await send()).status,200);
  assert.equal((await postboxStatus()).used,2);
  assert.equal(typeof globalThis.adminNotice,"function");
  reject=true;
  assert.equal((await help({email:"other@example.test"})).status,503);
  assert.equal((await postboxStatus()).used,3);
  await db.loginCode.createMany({data:Array.from({length:98},(_,i)=>({
    id:"mail:support:"+i, codeHash:"",expiresAt:new Date(0),
  }))});
  reject=false;
  assert.equal((await help({email:"new@example.test"})).status,429);
  assert.equal((await send("reserve@example.test")).status,200);
});

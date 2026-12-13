import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
// Full smoke test against an isolated, local Next server and disposable PostgreSQL.
const origin = process.env.VOWLY_SMOKE_ORIGIN ?? "http://127.0.0.1:3130";
const service = new URL(origin);
if (service.protocol !== "http:" || !["127.0.0.1","localhost","[::1]"].includes(service.hostname)) {
  throw new Error("Smoke testing is only allowed against an isolated loopback server.");
}
if (process.env.VOWLY_DISPOSABLE_DB !== "1") {
  throw new Error("Point the app at a disposable database and set VOWLY_DISPOSABLE_DB=1.");
}
let ownerCookie = "";
function checkCookie(res) {
 const cookies=res.headers.getSetCookie().map(s=>s.split(";")[0]).filter(s=>!s.endsWith("="));
 if(cookies.length) ownerCookie=cookies.join("; ");
}
async function req(path, { method="GET", body, owner=false, headers={} }={}) {
 const res=await fetch(origin+path,{method,headers:{...(owner?{Cookie:ownerCookie}:{}),...(body?{"Content-Type":"application/json"}:{}),...headers},body:body?JSON.stringify(body):undefined, redirect:"manual"});
 const raw=await res.text();
 let json; try { json=JSON.parse(raw); } catch { }
 return {res,raw,json};
}
const suffix=randomUUID().slice(0,8);
const draftSample={partnerOneName:"Ирина",partnerTwoName:"Лев",weddingDate:"2030-07-14",ceremonyTime:"15:00",theme:"CLASSIC",templateStyle:"CLASSIC",modules:["RSVP","MAP","TIMELINE","DRESS_CODE","COUNTDOWN"],personalLinks:true,acceptedTerms:true};
const created=await req("/api/wedding-sites",{method:"POST",body:draftSample});
assert.equal(created.res.status,201,created.raw);
checkCookie(created.res);
assert.ok(ownerCookie);
const path="/api/wedding-sites/"+created.json.id;
const guestPath="/wedding/"+created.json.slug;
const unpublished=await req(guestPath);
assert.equal(unpublished.res.status,404,"draft must not open for guest");
const register=await req("/api/auth/password",{method:"POST",owner:true,body:{identity:`vowly.qa.${suffix}@example.test`,password:"Only-for-QA-2027!",mode:"register"}});
assert.ok(register.res.ok,register.raw);checkCookie(register.res);
const owned=await req(path,{owner:true});
assert.ok(owned.res.ok,owned.raw);
assert.equal(owned.json.partnerOneName,"Ирина");
const permission=await req(path);
assert.equal(permission.res.status,403);
console.log("PASS create anonymous project, block draft access, attach the same project after registration");
const patch=await req(path+"/content",{method:"PATCH",owner:true,body:{...owned.json,designThemeId:null,decorativeAssetId:null,partnerOneName:"Мира",partnerTwoName:"Лев",weddingDate:"2030-08-03",moduleVisibility:{...owned.json.moduleVisibility,COUNTDOWN:false},hiddenBlocks:["FAQ"]}});
assert.ok(patch.res.ok,patch.raw);
const after=await req(path,{owner:true});
assert.equal(after.json.partnerOneName,"Мира");assert.equal(after.json.weddingDate,"2030-08-03");assert.equal(after.json.moduleVisibility.COUNTDOWN,false);
const publishing=await req(path,{method:"PATCH",owner:true,body:{status:"PUBLISHED",draftVersion:after.json.draftVersion}});
assert.ok(publishing.res.ok,publishing.raw);
const guest=await req(guestPath);
assert.equal(guest.res.status,200);
assert.ok(guest.raw.includes("Мира"),"published snapshot includes edited names");
const patch2=await req(path+"/content",{method:"PATCH",owner:true,body:{...after.json,designThemeId:null,decorativeAssetId:null,partnerOneName:"Инна"}});
assert.ok(patch2.res.ok,patch2.raw);
const unchanged=await req(guestPath);
assert.ok(unchanged.raw.includes("Мира"),"draft changes not on published page until update");
assert.ok(!unchanged.raw.includes("Инна"),"unpublished draft body was not served");
console.log("PASS names/date/module save and published snapshot stays unchanged after draft edits");
const reply= {name:"Гость Тест",requestId:randomUUID(),status:"ACCEPTED"};
const replypath="/api/wedding/"+created.json.slug+"/rsvp";
const answered=await req(replypath,{method:"POST",body:reply});
assert.ok(answered.res.ok,answered.raw.slice(0,300));
const retry=await req(replypath,{method:"POST",body:reply});
assert.ok(retry.res.ok,retry.raw.slice(0,300));
const d=await req(path,{owner:true});
assert.equal(d.json.guests.filter(x=>x.name===reply.name).length,1,"durable guest record, retry no duplicate");
assert.ok(!(await req(guestPath)).raw.includes(reply.name),"public response does not return guest roster");
console.log("PASS common RSVP saves to organizer view, retry does not duplicate, roster stays private");
const fresh=await req(path,{owner:true});
const edit2=await req(path+"/content",{method:"PATCH",owner:true,body:{...fresh.json,designThemeId:null,decorativeAssetId:null,partnerTwoName:"Егор"}});
assert.ok(edit2.res.ok,edit2.raw);
const stale=await req(path+"/content",{method:"PATCH",owner:true,body:{...fresh.json,designThemeId:null,decorativeAssetId:null,partnerTwoName:"Старый"}});
assert.equal(stale.res.status,412,stale.raw);
const guestCreate=await req(path+"/guests",{method:"POST",owner:true,body:{name:"Личная Гостья"}});
assert.ok(guestCreate.res.ok,guestCreate.raw);
const list=await req(path,{owner:true});
const personal=list.json.guests.find(x=>x.name==="Личная Гостья");
assert.ok(personal?.magicToken,"personal invited guest stored with link");
const personalPath="/api/guests/"+encodeURIComponent(personal.magicToken);
const accepted=await req(personalPath,{method:"PATCH",body:{status:"ACCEPTED"}});
assert.ok(accepted.res.ok,accepted.raw);
const ics=await req(personalPath+"/calendar");
assert.ok(ics.res.ok,ics.raw);
assert.ok(ics.raw.includes("BEGIN:VCALENDAR"));
assert.ok(!ics.raw.includes(personal.magicToken),"calendar should not transfer private tokens");
const publish2=await req(path,{method:"PATCH",owner:true,body:{status:"PUBLISHED",draftVersion:list.json.draftVersion}});
assert.ok(publish2.res.ok,publish2.raw);
const live2=await req(guestPath);
assert.ok(live2.raw.includes("Инна")&&live2.raw.includes("Егор"));
assert.ok(!live2.raw.includes("Личная Гостья"));
assert.equal((await req(path,{owner:true})).json.guests.find(x=>x.id===personal.id)?.status,"ACCEPTED");
const archive=await req(path,{method:"PATCH",owner:true,body:{status:"ARCHIVED"}});
assert.ok(archive.res.ok,archive.raw);
assert.equal((await req(guestPath)).res.status,404);
assert.equal((await req(personalPath+"/calendar")).res.status,404);
console.log("PASS stale save rejected, personal RSVP and calendar work, republish preserves answers, archive hides site and calendar");

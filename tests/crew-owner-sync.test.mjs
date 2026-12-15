import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {test} from "node:test";

registerHooks({resolve(name, context, next) {
  if (name.startsWith("@/")) return {shortCircuit:true,url:new URL("../src/"+name.slice(2)+".ts",import.meta.url).href};
  return next(name,context);
}});
const {useWeddingStore:store} = await import("@/features/constructor/model/wedding-store");
const save = await import("@/features/constructor/lib/persist-site-extras");
const start="2026-12-01T10:00:00.000Z";
const advanced="2026-12-01T10:00:01.000Z";
const next="2026-12-01T10:00:02.000Z";
const task={id:"stable",description:"Монтаж",time:"09:00",contactPerson:"Ирина"};
const moved={...task,time:"10:00"};
const siteId="example";
function fixture(t) {
  const snapshot={...store.getInitialState(),siteId,draftVersion:start,crewTimings:[task]};
  store.getState().initialize(snapshot);
  const statuses=[];
  const unsubscribe=save.watchEditorSaves(state=>statuses.push(state.phase));
  const edits=[];
  const remote={...store.getState(),draftVersion:advanced,crewTimings:[moved]};
  const original=globalThis.fetch;
  globalThis.fetch=async (url,options)=>{
    if (options.method==="PATCH") {
      edits.push(JSON.parse(options.body));
      return edits.at(-1).draftVersion===advanced ? Response.json({id:siteId,draftVersion:next}) :
        Response.json({code:"DRAFT_CONFLICT"},{status:412});
    }
    assert.equal(url,"/api/wedding-sites/"+siteId);
    assert.equal(options.cache,"no-store");
    return Response.json(remote);
  };
  t.after(()=>{unsubscribe();globalThis.fetch=original;});
  return {edits,remote,statuses,unsubscribe};
}
test("owner imports the live timing into the queue without another write or a page reload", async t=>{
  const {edits}=fixture(t);
  assert.equal(await save.syncCrewTimings(siteId,advanced),"synced");
  assert.deepEqual(store.getState().crewTimings,[moved]);
  assert.equal(store.getState().draftVersion,advanced);
  assert.equal(save.editorHasUnsavedChanges(),false);
  assert.equal(await save.persistSiteExtras(),advanced);
  assert.equal(edits.length,0);
  store.getState().setVenueAddress("Новая площадь");
  await save.persistSiteExtras();
  assert.equal(edits.length,1);
  assert.equal(edits[0].draftVersion,advanced);
  assert.equal("crewTimings" in edits[0],false);
});
test("a stale save can rebase an unrelated edit and a different field in the same row",async t=>{
  const {edits}=fixture(t);
  store.getState().setNames("Мария","Евгений");
  store.getState().updateCrewTiming(task.id,"description","Монтаж цветов");
  await save.persistSiteExtras();
  assert.equal(edits.length,2);
  assert.equal(edits[1].draftVersion,advanced);
  assert.equal(edits[1].partnerOneName,"Мария");
  assert.deepEqual(edits[1].crewTimings,[{...moved,description:"Монтаж цветов"}]);
  assert.deepEqual(store.getState().crewTimings,edits[1].crewTimings);
  assert.equal(store.getState().draftVersion,next);
});
test("simultaneous edits of the same field do not overwrite either version", async t=>{
  const {edits,statuses}=fixture(t);
  store.getState().updateCrewTiming(task.id,"time","11:15");
  await assert.rejects(save.persistSiteExtras());
  assert.equal(statuses.at(-1),"conflict");
  assert.equal(store.getState().crewTimings[0].time,"11:15");
  assert.equal(store.getState().draftVersion,start);
  assert.equal(edits.length,1);
});
test("an unrelated edit from another owner tab cannot be overwritten by adopting a newer draftVersion",async t=>{
  const {remote,edits}=fixture(t);
  remote.invitationText="Из другого окна";
  assert.equal(await save.syncCrewTimings(siteId,advanced),"blocked");
  assert.equal(store.getState().draftVersion,start);
  assert.deepEqual(store.getState().crewTimings,[task]);
  store.getState().updateCrewTiming(task.id,"contactPerson","Даша");
  await assert.rejects(save.persistSiteExtras());
  assert.equal(edits.length,1);
});
test("a slow poll cannot replace a newer session of the same wedding",async t=>{
  const {remote,unsubscribe}=fixture(t);
  const ready=Promise.withResolvers();
  globalThis.fetch=async()=>{await ready.promise;return Response.json(remote);};
  const poll=save.syncCrewTimings(siteId,advanced);
  unsubscribe();
  const nextSession=save.watchEditorSaves(()=>{});
  t.after(nextSession);
  ready.resolve();
  assert.equal(await poll,"deferred");
  assert.deepEqual(store.getState().crewTimings,[task]);
});
test("a clean remote deletion and new task are both reflected, but not during a focused edit",async t=>{
  const {remote}=fixture(t);
  const replacement={...moved,id:"new"};
  remote.crewTimings=[replacement];
  assert.equal(await save.syncCrewTimings(siteId,advanced,undefined,()=>({id:"stable",field:"time"})),"deferred");
  assert.deepEqual(store.getState().crewTimings,[task]);
  assert.equal(await save.syncCrewTimings(siteId,advanced),"synced");
  assert.deepEqual(store.getState().crewTimings,[replacement]);
});
test("the server's normal trimming and set ordering cannot break a later team sync",async t=>{
  const {remote,edits,unsubscribe}=fixture(t);
  unsubscribe();
  const customQuestion={id:"note",title:"  Пожелание  ",type:"TEXT",options:[],required:false};
  const original={
    venueAddress:"  Цветочная 15 ",hiddenBlocks:["WELCOME","FAQ"], customQuestions:[customQuestion],
    rsvpQuestionSettings:{...remote.rsvpQuestionSettings,labels:{accept:"  Конечно!  "},mealOptions:null},
  };
  store.setState(original);
  t.after(save.watchEditorSaves(()=>{}));
  Object.assign(remote,{
    venueAddress:"Цветочная 15",hiddenBlocks:["FAQ","WELCOME"],
    customQuestions:[{id:"note",title:"Пожелание",type:"TEXT",options:[]}],
    rsvpQuestionSettings:{...remote.rsvpQuestionSettings,labels:{accept:"Конечно!"}},
  });
  assert.equal(await save.syncCrewTimings(siteId,advanced),"synced");
  assert.equal(store.getState().venueAddress,original.venueAddress,"does not rewrite the coupled editor value");
  assert.equal(edits.length,0);
  remote.draftVersion=next;
  remote.rsvpQuestionSettings.labels.accept="Буду с радостью!";
  assert.equal(await save.syncCrewTimings(siteId,next),"blocked","a real answer edit stays protected");
  assert.equal(store.getState().draftVersion,advanced);
});

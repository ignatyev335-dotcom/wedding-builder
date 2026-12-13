import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { randomBytes } from "node:crypto";

const src = new URL("../src/", import.meta.url);
const dashboard = new URL("app/dashboard/page.tsx", src);
const source = readFileSync(dashboard, "utf8");

test("dashboard has one server guard; no legacy middleware rejects an Auth.js session first", () => {
  assert.match(source, /getCurrentUser\(\)/);
  assert.match(source, /!user/);
  assert.match(source, /ANONYMOUS/);
  assert.match(source, /redirect\(["']\/login/);
  for (const name of ["middleware.ts", "proxy.ts"]) {
    const file = new URL(name,src);
    if (existsSync(file)) assert.doesNotMatch(readFileSync(file,"utf8"), /getToken\(|NEXTAUTH_SECRET/);
  }
});

test("home is not a host-dependent constructor rewrite", () => {
  const page = readFileSync(new URL("app/page.tsx", src),"utf8");
  const config = readFileSync(new URL("../next.config.ts", src),"utf8");
  assert.doesNotMatch(page,/redirect\(.+constructor|[Xx]-[Ff]orwarded-[Hh]ost/);
  assert.doesNotMatch(config,/destination:\s*["']\/constructor/);
});

// Fake only the session providers and DB; exercise the real session precedence.
const mock = globalThis.__dashboardRouting = { cookie:null, authUser:null };
process.env.AUTH_SECRET = randomBytes(32).toString("base64url");
const mocks = new Map([
  ["next/headers", "export const cookies=async()=>({get:()=>({value:globalThis.__dashboardRouting.cookie})})"],
  ["@/auth", "export const auth=async()=>({user:globalThis.__dashboardRouting.authUser})"],
  ["@/lib/prisma", "export const prisma={user:{findUnique:async({where})=>({id:where.id})}}"],
]);
registerHooks({
  resolve(name,ctx,next) {
    if (mocks.has(name)) return {shortCircuit:true,url:"data:text/javascript," + encodeURIComponent(mocks.get(name))};
    return next(name,ctx);
  },
});
const session = await import("../src/lib/auth/session.ts");

test("no session, valid Auth.js user, and the native signed owner all reach the correct resolver",async()=>{
  assert.equal(await session.getCurrentUser(),null);
  mock.authUser={id:"oauth-fixture"};
  assert.equal((await session.getCurrentUser()).id,"oauth-fixture");
  mock.authUser=null;
  mock.cookie=session.createSessionToken("native-fixture");
  assert.equal((await session.getCurrentUser()).id,"native-fixture");
});

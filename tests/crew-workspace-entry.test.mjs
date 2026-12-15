import assert from "node:assert/strict";
import test from "node:test";

const { captureCrewInvite, invitationUrl, requestCrew, forgetCrewInvite, invalidCrewInvite } = await import(
  "../src/features/crew/ui/crew-workspace-access.ts"
);

const token = "A".repeat(43);
const second = "B".repeat(43);
function browser(hash = "") {
  const values = new Map();
  const events = [];
  const ctx = {
    location: { pathname: "/team/project-a", search: "?example=2", hash },
    history: { state: { keep: true }, replaceState: (state, _title, url) => {
      events.push(["history", state, url]); ctx.location.hash = "";
    }},
    sessionStorage: {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => { events.push(["store", key]); values.set(key, value); },
      removeItem: key => { values.delete(key); },
    },
  };
  return { ctx, events };
}

test("capture scrubs the fragment before saving a tab-local and workspace-scoped token", () => {
  const { ctx, events } = browser("#invite=" + token);
  assert.equal(captureCrewInvite("project-a", null, ctx), token);
  assert.deepEqual(events[0], ["history", { keep: true }, "/team/project-a?example=2"]);
  assert.equal(captureCrewInvite("project-a", null, ctx), token);
  assert.equal(captureCrewInvite("project-b", null, ctx), null);
  ctx.location.hash = "#invite=" + second;
  assert.equal(captureCrewInvite("project-a", token, ctx), second);
  forgetCrewInvite("project-a", ctx);
  assert.equal(captureCrewInvite("project-a", null, ctx), null);
});

test("owner entry explicitly clears a saved token and removes the owner parameter", () => {
  const { ctx, events } = browser("#invite=" + token);
  captureCrewInvite("project-a", null, ctx);
  ctx.location.search = "?owner=1&example=2";
  assert.equal(captureCrewInvite("project-a", token, ctx), null);
  assert.deepEqual(events.at(-1), ["history", { keep: true }, "/team/project-a?example=2"]);
  ctx.location.search = "";
  assert.equal(captureCrewInvite("project-a", null, ctx), null);
});

test("capture works with blocked storage and discards malformed duplicate invitations", () => {
  const blocked = browser("#invite=" + token);
  Object.defineProperty(blocked.ctx, "sessionStorage", { get() { throw new Error("disabled"); } });
  assert.equal(captureCrewInvite("project-a", null, blocked.ctx), token);
  assert.equal(captureCrewInvite("project-a", token, blocked.ctx), token);
  blocked.ctx.location.hash = "#invite=" + token + "&invite=" + second;
  assert.equal(captureCrewInvite("project-a", token, blocked.ctx), invalidCrewInvite);
  assert.equal(blocked.ctx.location.hash, "");
});

test("only exact same-origin workspace invitation links are eligible to share", () => {
  const origin = "https://vowly.test";
  const path = "/team/project-a#invite=" + token;
  assert.equal(invitationUrl(path, origin, "project-a"), origin + path);
  for (const other of ["https://other.invalid" + path, "/team/project-b#invite=" + token,
    "/team/project-a?token=leaked#invite=" + token, "/team/project-a#invite=bad", "javascript:void(0)"]) {
    assert.equal(invitationUrl(other, origin, "project-a"), null);
  }
});

test("requests never put crew credentials in URLs or follow redirects", async () => {
  const calls = [];
  const accept = async (url, opts) => { calls.push([url, opts]); return Response.json({ role: "OWNER" }); };
  assert.deepEqual(await requestCrew("project-a", null, {}, accept), { role: "OWNER" });
  await requestCrew("project-a", token, { members: true, method: "POST", data: { name: "Оля", role: "MEMBER" } }, accept);
  assert.equal(calls[0][0], "/api/crew-workspaces/project-a");
  assert.equal(new Headers(calls[0][1].headers).has("X-Crew-Token"), false);
  assert.equal(calls[1][0], "/api/crew-workspaces/project-a/members");
  const opts = calls[1][1];
  assert.equal(new Headers(opts.headers).get("X-Crew-Token"), token);
  assert.equal(opts.credentials, "same-origin");
  assert.equal(opts.referrerPolicy, "no-referrer");
  assert.equal(opts.cache, "no-store");
  assert.equal(opts.redirect, "error");
  assert.equal(Object.values(JSON.parse(opts.body)).includes(token), false);
  await assert.rejects(() => requestCrew("project-a", token, {}, async () => Response.json({
    error: "internal detail must not be forwarded", code: "CONFLICT",
  }, { status: 409 })), error => error.status === 409 && !error.message.includes("internal detail"));
});

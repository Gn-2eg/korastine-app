/* Local tests for the news scheduler Worker: no network, a fake fetch records
 * exactly what the Worker would send to GitHub.
 * Run: node workers/news-scheduler/test.mjs
 */
import assert from "node:assert/strict";
import worker, {runOnce} from "./worker.mjs";

const env = {GITHUB_TOKEN: "tok_test", GITHUB_REPO: "Gn-2eg/korastine-app", WORKFLOW_FILE: "news-auto-publish.yml", GITHUB_REF: "main"};
let pass = 0;
const t = (name, fn) => fn().then(() => { pass++; console.log("ok   " + name); });

function fakeFetch(handler) {
  const calls = [];
  const impl = async (url, init = {}) => {
    calls.push({url, method: init.method || "GET", headers: init.headers || {}, body: init.body});
    return handler(url, init);
  };
  impl.calls = calls;
  return impl;
}
const json = (status, body) => ({status, ok: status < 300, json: async () => body, text: async () => JSON.stringify(body)});

await t("dispatches when nothing is running", async () => {
  const f = fakeFetch((url) => url.includes("/runs?")
    ? json(200, {workflow_runs: [{id: 1, status: "completed"}]})
    : json(204, null));
  const r = await runOnce(env, f);
  assert.equal(r.action, "dispatched");
  const post = f.calls.find(c => c.method === "POST");
  assert.ok(post, "no POST issued");
  assert.equal(post.url, "https://api.github.com/repos/Gn-2eg/korastine-app/actions/workflows/news-auto-publish.yml/dispatches");
  assert.deepEqual(JSON.parse(post.body), {ref: "main"});
  assert.equal(post.headers.authorization, "Bearer tok_test");
  assert.equal(post.headers["x-github-api-version"], "2022-11-28");
  assert.equal(f.calls.filter(c => c.method === "POST").length, 1);
});

await t("skips while a run is in progress", async () => {
  const f = fakeFetch((url) => url.includes("/runs?")
    ? json(200, {workflow_runs: [{id: 7, status: "in_progress"}, {id: 6, status: "completed"}]})
    : json(204, null));
  const r = await runOnce(env, f);
  assert.equal(r.action, "skipped");
  assert.equal(r.run, 7);
  assert.equal(f.calls.filter(c => c.method === "POST").length, 0);
});

await t("skips while a run is queued", async () => {
  const f = fakeFetch((url) => url.includes("/runs?") ? json(200, {workflow_runs: [{id: 9, status: "queued"}]}) : json(204, null));
  const r = await runOnce(env, f);
  assert.equal(r.action, "skipped");
  assert.equal(f.calls.filter(c => c.method === "POST").length, 0);
});

await t("reports a 403 dispatch without throwing", async () => {
  const f = fakeFetch((url) => url.includes("/runs?")
    ? json(200, {workflow_runs: []})
    : {status: 403, ok: false, text: async () => '{"message":"Resource not accessible by personal access token"}'});
  const r = await runOnce(env, f);
  assert.equal(r.action, "error");
  assert.equal(r.reason, "dispatch 403");
  assert.match(r.detail, /not accessible/);
});

await t("reports a 422 (workflow_dispatch not declared) as an error", async () => {
  const f = fakeFetch((url) => url.includes("/runs?") ? json(200, {workflow_runs: []}) : {status: 422, ok: false, text: async () => "no dispatch trigger"});
  const r = await runOnce(env, f);
  assert.equal(r.action, "error");
  assert.equal(r.reason, "dispatch 422");
});

await t("a failing runs probe still dispatches", async () => {
  const f = fakeFetch((url) => url.includes("/runs?") ? {status: 500, ok: false, text: async () => "boom"} : json(204, null));
  const r = await runOnce(env, f);
  assert.equal(r.action, "dispatched");
});

await t("a throwing runs probe still dispatches", async () => {
  const f = fakeFetch((url) => { if (url.includes("/runs?")) throw new Error("dns"); return json(204, null); });
  const r = await runOnce(env, f);
  assert.equal(r.action, "dispatched");
});

await t("no token means no request at all", async () => {
  const f = fakeFetch(() => json(204, null));
  const r = await runOnce({}, f);
  assert.equal(r.action, "error");
  assert.equal(f.calls.length, 0);
});

await t("scheduled handler logs and returns the result", async () => {
  const f = fakeFetch((url) => url.includes("/runs?") ? json(200, {workflow_runs: []}) : json(204, null));
  const orig = globalThis.fetch;
  globalThis.fetch = f;
  try {
    const r = await worker.scheduled({cron: "*/30 * * * *"}, env, {waitUntil() {}});
    assert.equal(r.action, "dispatched");
  } finally { globalThis.fetch = orig; }
});

await t("/health reports configuration without the token value", async () => {
  const res = await worker.fetch(new Request("https://w.example/health"), env);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.token, "set");
  assert.equal(JSON.stringify(body).includes("tok_test"), false);
});

await t("/run without the key is refused and dispatches nothing", async () => {
  const f = fakeFetch(() => json(204, null));
  const orig = globalThis.fetch;
  globalThis.fetch = f;
  try {
    const res = await worker.fetch(new Request("https://w.example/run", {method: "POST"}), {...env, TRIGGER_KEY: "k"});
    assert.equal(res.status, 401);
    assert.equal(f.calls.length, 0);
  } finally { globalThis.fetch = orig; }
});

await t("/run with the key dispatches once", async () => {
  const f = fakeFetch((url) => url.includes("/runs?") ? json(200, {workflow_runs: []}) : json(204, null));
  const orig = globalThis.fetch;
  globalThis.fetch = f;
  try {
    const res = await worker.fetch(new Request("https://w.example/run", {method: "POST", headers: {"x-trigger-key": "k"}}), {...env, TRIGGER_KEY: "k"});
    assert.equal(res.status, 200);
    assert.equal((await res.json()).action, "dispatched");
    assert.equal(f.calls.filter(c => c.method === "POST").length, 1);
  } finally { globalThis.fetch = orig; }
});

await t("unknown path is 404 and dispatches nothing", async () => {
  const f = fakeFetch(() => json(204, null));
  const orig = globalThis.fetch;
  globalThis.fetch = f;
  try {
    const res = await worker.fetch(new Request("https://w.example/"), env);
    assert.equal(res.status, 404);
    assert.equal(f.calls.length, 0);
  } finally { globalThis.fetch = orig; }
});

console.log("news scheduler: " + pass + " passed");

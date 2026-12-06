/* KORASTINE news scheduler.
 *
 * Cloudflare Cron Trigger every 30 minutes, dispatching the repository's own
 * news publish workflow (news-auto-publish.yml) with ref main. GitHub's
 * scheduler delivers only a small fraction of its cron fires in this
 * repository, so the cadence is driven from here instead.
 *
 * This is a trigger, not an edit: the workflow file belongs to the data side
 * and is only ever dispatched, never modified from here.
 *
 * Secrets (Worker secrets, never in this file):
 *   GITHUB_TOKEN   fine-grained PAT, repository Gn-2eg/korastine-app,
 *                  permission Actions: Read and write. Nothing else.
 * Optional secrets:
 *   TRIGGER_KEY    if set, POST /run with header x-trigger-key matching it
 *                  dispatches once, for a manual verification run.
 * Optional vars (plain text, wrangler/API "vars"):
 *   GITHUB_REPO    default Gn-2eg/korastine-app
 *   WORKFLOW_FILE  default news-auto-publish.yml
 *   GITHUB_REF     default main
 */
const API = "https://api.github.com";
const DEFAULTS = {
  repo: "Gn-2eg/korastine-app",
  workflow: "news-auto-publish.yml",
  ref: "main"
};

function settings(env) {
  return {
    token: env.GITHUB_TOKEN || "",
    repo: env.GITHUB_REPO || DEFAULTS.repo,
    workflow: env.WORKFLOW_FILE || DEFAULTS.workflow,
    ref: env.GITHUB_REF || DEFAULTS.ref
  };
}

function headers(token) {
  return {
    authorization: "Bearer " + token,
    accept: "application/vnd.github+json",
    "x-github-api-version": "2022-11-28",
    "content-type": "application/json",
    "user-agent": "korastine-news-scheduler"
  };
}

/* One decision, one dispatch. Returns a small result object so the caller (and
 * the tests) can see exactly what happened; it never throws. */
export async function runOnce(env, fetchImpl = globalThis.fetch, now = Date.now) {
  const {token, repo, workflow, ref} = settings(env);
  if (!token) return {action: "error", reason: "GITHUB_TOKEN missing"};

  const base = API + "/repos/" + repo + "/actions/workflows/" + encodeURIComponent(workflow);

  /* Do not pile runs up: the workflow has a concurrency group that queues, and
   * a 7-minute build against a 30-minute cadence leaves no room for overlap. */
  try {
    const probe = await fetchImpl(base + "/runs?per_page=20", {method: "GET", headers: headers(token)});
    if (probe.status === 200) {
      const body = await probe.json();
      const busy = (body.workflow_runs || []).find(r =>
        r.status === "in_progress" || r.status === "queued" || r.status === "requested" || r.status === "waiting");
      if (busy) return {action: "skipped", reason: "run " + busy.id + " is " + busy.status, run: busy.id};
    } else if (probe.status === 401 || probe.status === 403) {
      return {action: "error", reason: "runs probe " + probe.status};
    }
    /* Any other probe status is not fatal: dispatch anyway, the dispatch call
     * carries the real answer. */
  } catch (e) {
    /* Network trouble on the probe must not stop the trigger. */
  }

  try {
    const res = await fetchImpl(base + "/dispatches", {
      method: "POST",
      headers: headers(token),
      body: JSON.stringify({ref})
    });
    if (res.status === 204) return {action: "dispatched", repo, workflow, ref, at: new Date(now()).toISOString()};
    let detail = "";
    try { detail = (await res.text()).slice(0, 300); } catch (e) {}
    return {action: "error", reason: "dispatch " + res.status, detail, repo, workflow, ref};
  } catch (e) {
    return {action: "error", reason: "dispatch threw: " + (e && e.message ? e.message : String(e))};
  }
}

export default {
  async scheduled(event, env, ctx) {
    const result = await runOnce(env);
    /* Keep the outcome in the Worker log; a failed dispatch is visible as a
     * non-204 or an error line rather than a silent no-op. */
    if (result.action === "error") console.error("news-dispatch", JSON.stringify(result));
    else console.log("news-dispatch", JSON.stringify(result));
    return result;
  },

  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      const {repo, workflow, ref, token} = settings(env);
      return Response.json({ok: true, service: "korastine-news-scheduler", repo, workflow, ref, token: token ? "set" : "missing"},
        {headers: {"cache-control": "no-store"}});
    }
    if (url.pathname === "/run" && request.method === "POST") {
      if (!env.TRIGGER_KEY || request.headers.get("x-trigger-key") !== env.TRIGGER_KEY) {
        return Response.json({ok: false, error: "unauthorized"}, {status: 401, headers: {"cache-control": "no-store"}});
      }
      const result = await runOnce(env);
      return Response.json(result, {status: result.action === "error" ? 502 : 200, headers: {"cache-control": "no-store"}});
    }
    return Response.json({ok: false, error: "not found"}, {status: 404, headers: {"cache-control": "no-store"}});
  }
};

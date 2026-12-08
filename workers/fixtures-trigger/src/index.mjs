// Korastine fixtures trigger.
//
// GitHub's scheduler fires this repository's five-minute cron twice in eight hours, which is
// what froze fixtures.json on 2026-12-08 and blocked publication. This Worker runs on a
// Cloudflare cron instead, reads public state, and dispatches the fixtures workflow only when
// the published snapshot is genuinely stale.
//
// Routes:
//   GET /health  -> JSON state and the decision this minute (no secret needed, safe to monitor)
//   cron         -> the same check, and a workflow_dispatch when the decision says so


// --- decision logic (pure, no network) -------------------------------------------------
export const DEFAULT_CONFIG = {
  repo: "Gn-2eg/korastine-app",
  ref: "main",
  workflowFile: "fixtures.yml",
  // fixtures.json carries our own write time, so this age is exactly "how long since the
  // pipeline last refreshed", which is the thing this trigger exists to bound.
  staleMinutes: 12,
  dispatchCooldownMinutes: 10,
  // Anything older than this is a health problem, not just a pending dispatch.
  maxAgeMinutes: 60
};

const MIN = 60000;

export function decide({ now, fixturesUpdatedAt, runs = [], config = {} }) {
  const cfg = Object.assign({}, DEFAULT_CONFIG, config);
  const nowMs = Number(now);
  const stamp = Number(fixturesUpdatedAt);
  const inFlight = runs.find((r) => r.status === "queued" || r.status === "in_progress") || null;
  const newest = runs
    .slice()
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0] || null;
  const lastDispatch = runs
    .filter((r) => r.event === "workflow_dispatch")
    .map((r) => Date.parse(r.created_at))
    .filter(Number.isFinite)
    .sort((a, b) => b - a)[0] || null;
  const ageMinutes = Number.isFinite(stamp) ? Math.round((nowMs - stamp) / MIN) : null;
  const base = {
    checkedAt: new Date(nowMs).toISOString(),
    fixturesUpdatedAt: Number.isFinite(stamp) ? new Date(stamp).toISOString() : null,
    ageMinutes,
    staleMinutes: cfg.staleMinutes,
    maxAgeMinutes: cfg.maxAgeMinutes,
    inFlight: inFlight ? { id: inFlight.id, status: inFlight.status, event: inFlight.event } : null,
    lastRun: newest
      ? {
          id: newest.id,
          event: newest.event,
          status: newest.status,
          conclusion: newest.conclusion,
          createdAt: newest.created_at
        }
      : null,
    lastDispatchAt: lastDispatch ? new Date(lastDispatch).toISOString() : null,
    cooldownMinutes: cfg.dispatchCooldownMinutes
  };

  if (!Number.isFinite(stamp)) {
    return Object.assign(base, { action: "dispatch", reason: "no-stamp", ok: false });
  }
  const ok = ageMinutes <= cfg.maxAgeMinutes;
  if (inFlight) {
    return Object.assign(base, { action: "skip", reason: "run-in-progress", ok });
  }
  if (ageMinutes <= cfg.staleMinutes) {
    return Object.assign(base, { action: "skip", reason: "fresh", ok });
  }
  if (lastDispatch && nowMs - lastDispatch < cfg.dispatchCooldownMinutes * MIN) {
    return Object.assign(base, { action: "skip", reason: "cooldown", ok });
  }
  return Object.assign(base, { action: "dispatch", reason: "stale", ok });
}

// --- worker -----------------------------------------------------------------------------
const UA = "korastine-fixtures-trigger/1.0 (+https://korastine.de5.net)";

function config(env) {
  return {
    repo: env.REPO || DEFAULT_CONFIG.repo,
    ref: env.REF || DEFAULT_CONFIG.ref,
    workflowFile: env.WORKFLOW_FILE || DEFAULT_CONFIG.workflowFile,
    staleMinutes: Number(env.STALE_MINUTES || DEFAULT_CONFIG.staleMinutes),
    dispatchCooldownMinutes: Number(
      env.DISPATCH_COOLDOWN_MINUTES || DEFAULT_CONFIG.dispatchCooldownMinutes
    ),
    maxAgeMinutes: Number(env.MAX_AGE_MINUTES || DEFAULT_CONFIG.maxAgeMinutes)
  };
}

async function github(env, path, init = {}) {
  const headers = Object.assign(
    {
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      "user-agent": UA
    },
    init.headers || {}
  );
  if (env.GITHUB_TOKEN) headers.authorization = `Bearer ${env.GITHUB_TOKEN}`;
  return fetch(`https://api.github.com${path}`, Object.assign({}, init, { headers }));
}

// Public reads only: the runs list and the published snapshot. No secret is required to
// answer "is the snapshot stale", which is what makes the dry run possible.
export async function readState(env) {
  const cfg = config(env);
  const [runsRes, fixturesRes] = await Promise.all([
    github(env, `/repos/${cfg.repo}/actions/workflows/${cfg.workflowFile}/runs?per_page=10`),
    fetch(`https://raw.githubusercontent.com/${cfg.repo}/${cfg.ref}/fixtures.json`, {
      headers: { "user-agent": UA, "cache-control": "no-cache" }
    })
  ]);
  const state = { cfg, runs: [], runsError: null, fixturesUpdatedAt: null, fixturesError: null };
  if (runsRes.ok) {
    const body = await runsRes.json();
    state.runs = body.workflow_runs || [];
  } else {
    state.runsError = `HTTP ${runsRes.status}`;
  }
  if (fixturesRes.ok) {
    const body = await fixturesRes.json();
    state.fixturesUpdatedAt = Date.parse(body.updatedAt);
  } else {
    state.fixturesError = `HTTP ${fixturesRes.status}`;
  }
  return state;
}

export function evaluate(state, now = Date.now()) {
  const decision = decide({
    now,
    fixturesUpdatedAt: state.fixturesUpdatedAt,
    runs: state.runs,
    config: state.cfg
  });
  return Object.assign(decision, {
    source: {
      repo: state.cfg.repo,
      ref: state.cfg.ref,
      workflow: state.cfg.workflowFile,
      runsError: state.runsError,
      fixturesError: state.fixturesError
    }
  });
}

async function dispatch(env, cfg, reason) {
  if (!env.GITHUB_TOKEN) {
    return { dispatched: false, error: "GITHUB_TOKEN is not set, cannot dispatch" };
  }
  const res = await github(
    env,
    `/repos/${cfg.repo}/actions/workflows/${cfg.workflowFile}/dispatches`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ref: cfg.ref })
    }
  );
  const out = { dispatched: res.ok, status: res.status, reason };
  if (!res.ok) out.error = (await res.text()).slice(0, 300);
  return out;
}

async function check(env, trigger) {
  const state = await readState(env);
  const decision = evaluate(state);
  const result = { trigger, decision };
  if (decision.action === "dispatch") {
    result.dispatch = await dispatch(env, state.cfg, decision.reason);
  }
  console.log(JSON.stringify({ event: "fixtures-trigger", trigger, result }));
  return result;
}

export default {
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(check(env, "cron"));
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/" || url.pathname === "/health") {
      const result = await check(env, "http").catch((e) => ({
        error: String((e && e.message) || e)
      }));
      const decision = result.decision || {};
      const body = {
        service: "korastine-fixtures-trigger",
        ok: decision.ok === true,
        ...result
      };
      return new Response(JSON.stringify(body, null, 2), {
        status: 200,
        headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
      });
    }
    return new Response("not found\n", { status: 404 });
  }
};

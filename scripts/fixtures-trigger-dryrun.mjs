// Dry run for the fixtures trigger. Uses only public endpoints and needs no token, so the
// logic can be proven before any secret exists.
//
//   node scripts/fixtures-trigger-dryrun.mjs              # real state, prints the decision
//   node scripts/fixtures-trigger-dryrun.mjs --json       # same, machine readable
//   node scripts/fixtures-trigger-dryrun.mjs --self-test  # case table, no network
//
// Exit codes: 0 when the logic ran, 1 when --self-test found a failing case.

import { decide, DEFAULT_CONFIG } from "../workers/fixtures-trigger/src/index.mjs";

const REPO = DEFAULT_CONFIG.repo;
const REF = DEFAULT_CONFIG.ref;
const WORKFLOW = DEFAULT_CONFIG.workflowFile;
const MIN = 60000;

async function readState() {
  const [runsRes, fixturesRes] = await Promise.all([
    fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${WORKFLOW}/runs?per_page=10`, {
      headers: { accept: "application/vnd.github+json", "user-agent": "korastine-fixtures-trigger" }
    }),
    fetch(`https://raw.githubusercontent.com/${REPO}/${REF}/fixtures.json`, {
      headers: { "user-agent": "korastine-fixtures-trigger", "cache-control": "no-cache" }
    })
  ]);
  const out = { runs: [], runsError: null, fixturesUpdatedAt: null, fixturesError: null };
  if (runsRes.ok) out.runs = (await runsRes.json()).workflow_runs || [];
  else out.runsError = `HTTP ${runsRes.status}`;
  if (fixturesRes.ok) out.fixturesUpdatedAt = Date.parse((await fixturesRes.json()).updatedAt);
  else out.fixturesError = `HTTP ${fixturesRes.status}`;
  return out;
}

const cases = [
  {
    name: "fresh snapshot, nothing to do",
    now: "2026-12-08T15:00:00Z",
    fixturesUpdatedAt: "2026-12-08T14:55:00Z",
    runs: [{ id: 1, event: "schedule", status: "completed", conclusion: "success", created_at: "2026-12-08T14:55:02Z" }],
    expect: { action: "skip", reason: "fresh", ok: true }
  },
  {
    name: "stale snapshot, no run in flight, dispatches",
    now: "2026-12-08T15:00:00Z",
    fixturesUpdatedAt: "2026-12-08T14:35:00Z",
    runs: [{ id: 2, event: "schedule", status: "completed", conclusion: "success", created_at: "2026-12-08T07:41:07Z" }],
    expect: { action: "dispatch", reason: "stale", ok: true }
  },
  {
    name: "stale snapshot but a run is already queued",
    now: "2026-12-08T15:00:00Z",
    fixturesUpdatedAt: "2026-12-08T14:35:00Z",
    runs: [{ id: 3, event: "workflow_dispatch", status: "queued", conclusion: null, created_at: "2026-12-08T14:59:00Z" }],
    expect: { action: "skip", reason: "run-in-progress", ok: true }
  },
  {
    name: "stale snapshot, dispatched two minutes ago, waits",
    now: "2026-12-08T15:00:00Z",
    fixturesUpdatedAt: "2026-12-08T14:35:00Z",
    runs: [{ id: 4, event: "workflow_dispatch", status: "completed", conclusion: "success", created_at: "2026-12-08T14:58:00Z" }],
    expect: { action: "skip", reason: "cooldown", ok: true }
  },
  {
    name: "unreadable snapshot stamp, dispatches and reports unhealthy",
    now: "2026-12-08T15:00:00Z",
    fixturesUpdatedAt: null,
    runs: [],
    expect: { action: "dispatch", reason: "no-stamp", ok: false }
  },
  {
    name: "snapshot older than the health ceiling",
    now: "2026-12-08T15:00:00Z",
    fixturesUpdatedAt: "2026-12-08T12:00:00Z",
    runs: [],
    expect: { action: "dispatch", reason: "stale", ok: false }
  }
];

function selfTest() {
  let failed = 0;
  for (const c of cases) {
    const got = decide({
      now: Date.parse(c.now),
      fixturesUpdatedAt: c.fixturesUpdatedAt === null ? NaN : Date.parse(c.fixturesUpdatedAt),
      runs: c.runs
    });
    const pass =
      got.action === c.expect.action && got.reason === c.expect.reason && got.ok === c.expect.ok;
    if (!pass) failed++;
    console.log(
      `${pass ? "PASS" : "FAIL"} ${c.name} -> ${got.action}/${got.reason}/ok=${got.ok}` +
        (pass ? "" : ` (expected ${c.expect.action}/${c.expect.reason}/ok=${c.expect.ok})`)
    );
  }
  console.log(`\n${cases.length - failed}/${cases.length} cases passed`);
  return failed;
}

const args = process.argv.slice(2);
if (args.includes("--self-test")) {
  process.exitCode = selfTest() ? 1 : 0;
} else {
  const state = await readState();
  const decision = decide({
    now: Date.now(),
    fixturesUpdatedAt: state.fixturesUpdatedAt,
    runs: state.runs
  });
  const out = Object.assign(decision, { source: state });
  if (args.includes("--json")) {
    console.log(JSON.stringify(out, null, 2));
  } else {
    console.log(`snapshot   ${decision.fixturesUpdatedAt || "unreadable"} (${decision.ageMinutes ?? "?"} min old)`);
    console.log(`last run   ${decision.lastRun ? `#${decision.lastRun.id} ${decision.lastRun.event} ${decision.lastRun.conclusion || decision.lastRun.status} at ${decision.lastRun.createdAt}` : "none"}`);
    console.log(`in flight  ${decision.inFlight ? `#${decision.inFlight.id} ${decision.inFlight.status}` : "none"}`);
    console.log(`thresholds stale>${decision.staleMinutes}m cooldown ${decision.cooldownMinutes}m health>${decision.maxAgeMinutes}m`);
    console.log(`decision   ${decision.action.toUpperCase()} (${decision.reason}), ok=${decision.ok}`);
    if (state.runsError) console.log(`runs error ${state.runsError}`);
    if (state.fixturesError) console.log(`fixtures error ${state.fixturesError}`);
    if (decision.action === "dispatch") console.log("dry run: no dispatch sent");
  }
}

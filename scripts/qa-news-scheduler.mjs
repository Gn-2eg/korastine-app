/* Guards for the news scheduler Worker.
 *
 * The Worker exists because GitHub's scheduler in this repository delivers only
 * a small fraction of its cron fires; news-auto-publish.yml therefore needs a
 * trigger that actually fires every 30 minutes. These checks keep the Worker
 * honest about the workflow it dispatches: the workflow must declare
 * workflow_dispatch, its publish job must accept ref main, and the Worker must
 * never send more than one dispatch per fire.
 */
import fs from "node:fs";
import {execFileSync} from "node:child_process";

let fail = 0;
const t = (n, ok, detail) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n + (ok || !detail ? "" : " — " + detail)); };

const worker = fs.readFileSync("workers/news-scheduler/worker.mjs", "utf8");
const deploy = fs.readFileSync("workers/news-scheduler/deploy.sh", "utf8");
const workflow = fs.readFileSync(".github/workflows/news-auto-publish.yml", "utf8");

t("worker dispatches the news publish workflow", /news-auto-publish\.yml/.test(worker));
t("worker dispatches with ref main", /ref: "main"/.test(worker) || /GITHUB_REF \|\| DEFAULTS\.ref/.test(worker));
t("worker declares a scheduled handler", /async scheduled\(/.test(worker));
t("worker uses a Cron Trigger, not a self-scheduling loop", !/setTimeout|setInterval/.test(worker));
t("worker skips while a run is queued or in progress", /in_progress/.test(worker) && /queued/.test(worker));
t("worker sends exactly one dispatch per fire", (worker.match(/\/dispatches/g) || []).length === 1);
t("worker refuses /run without the trigger key", /unauthorized/.test(worker) && /TRIGGER_KEY/.test(worker));
t("worker health check never echoes the token", /token: token \? "set" : "missing"/.test(worker));
t("deploy sets the cron schedule", /\/schedules/.test(deploy) && /CRON/.test(deploy));
t("deploy defaults to a 30-minute cadence", /\*\/30 \* \* \* \*/.test(deploy));
t("deploy never prints the GitHub token", !/echo[^\n]*GH_ACTIONS_TOKEN/.test(deploy));
t("workflow declares workflow_dispatch", /^\s{2}workflow_dispatch:/m.test(workflow), "dispatch would 422 without it");
t("workflow publish job accepts refs/heads/main", /refs\/heads\/main/.test(workflow), "a dispatch with another ref would build but never publish");

let tests = "";
try {
  tests = execFileSync("node", ["workers/news-scheduler/test.mjs"], {encoding: "utf8"});
} catch (e) {
  tests = String(e.stdout || "") + String(e.stderr || "");
}
const m = tests.match(/news scheduler: (\d+) passed/);
t("worker unit tests pass", !!m, tests.trim().split("\n").slice(-3).join(" | "));

console.log(fail === 0 ? "news scheduler: all passed" : "news scheduler: " + fail + " failed");
process.exit(fail === 0 ? 0 : 1);

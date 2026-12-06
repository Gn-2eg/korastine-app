// Every team name on the generated pages must render in Arabic. Names with no entry in
// scripts/national-names-ar.json are listed in scripts/team-names-ar-pending.json; that
// file is the known backlog, and this check fails when a name appears that is not on it,
// so a refreshed scoreboard cannot quietly add Latin names to the pages again.
import fs from 'node:fs';
import path from 'node:path';

const pending = new Set(JSON.parse(fs.readFileSync('scripts/team-names-ar-pending.json', 'utf8')));
const latin = /^[A-Za-z]/;
const found = new Set();

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p);
    else if (entry.name === 'index.html') {
      const html = fs.readFileSync(p, 'utf8');
      for (const m of html.matchAll(/<bdi>([^<]+)<\/bdi>/g)) {
        const name = m[1].trim();
        if (latin.test(name)) found.add(name);
      }
    }
  }
}
if (fs.existsSync('team')) walk('team');

const added = [...found].filter((n) => !pending.has(n)).sort();
const gone = [...pending].filter((n) => !found.has(n)).sort();
console.log('TEAM_NAMES_AR ' + JSON.stringify({ pending: pending.size, found: found.size, added: added.length, gone: gone.length }));
if (added.length) {
  console.log('new Latin names with no Arabic entry: ' + added.join(' | '));
  process.exit(1);
}
if (gone.length) console.log('now translated or gone (remove from pending): ' + gone.join(' | '));

// The app draws team names from the same map, inlined into app.js so it applies before
// the first paint. This keeps the two copies from drifting apart.
const inline = /var KS_AR_NAMES=(\{[\s\S]*?\});/.exec(fs.readFileSync("app.js", "utf8"));
if (!inline) {
  console.log("app.js carries no KS_AR_NAMES block");
  process.exit(1);
}
const appMap = JSON.parse(inline[1]);
const fileMap = JSON.parse(fs.readFileSync("scripts/national-names-ar.json", "utf8"));
const drift = Object.keys({ ...appMap, ...fileMap }).filter((k) => appMap[k] !== fileMap[k]);
if (drift.length) {
  console.log("app.js name map differs from scripts/national-names-ar.json: " + drift.slice(0, 8).join(" | ") + (drift.length > 8 ? " (+" + (drift.length - 8) + ")" : ""));
  process.exit(1);
}
console.log("app name map in sync: " + Object.keys(appMap).length + " entries");

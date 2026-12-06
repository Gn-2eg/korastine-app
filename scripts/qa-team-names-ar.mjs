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

#!/usr/bin/env node
/* KORASTINE — the service worker shell precache must match what index.html loads.
 *
 * A stale entry here is silent: the HTML asks for app.js?v=253 while the worker
 * precaches app.js?v=252, so installed clients keep the previous build and only a
 * publish-time check notices. This proves the two agree for every shell file the
 * page loads directly, before a merge.
 */
import fs from "node:fs";
import assert from "node:assert/strict";

const sw = fs.readFileSync("sw.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");

const block = sw.match(/const SHELL = \[([\s\S]*?)\n\];/);
assert.ok(block, "sw.js SHELL array not found");

const shell = new Map();
for (const m of block[1].matchAll(/"\.\/([^"?]+)(?:\?v=([^"]+))?"/g)) shell.set(m[1], m[2] || null);
assert.ok(shell.size > 20, `sw.js SHELL looks empty (${shell.size} entries)`);

const loaded = new Map();
for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  const mm = m[1].match(/^(?:\.\/)?([^"?#]+)(?:\?v=([^"&]+))?$/);
  if (!mm) continue;
  loaded.set(mm[1], mm[2] || null);
}

const drift = [];
for (const [file, version] of shell) {
  if (!loaded.has(file)) continue;
  if (loaded.get(file) !== version) drift.push({file, precached: version, loaded: loaded.get(file)});
}
assert.equal(drift.length, 0, "shell precache drift: " + JSON.stringify(drift));

console.log("SHELL_PRECACHE_PASS", JSON.stringify({shellEntries: shell.size, matched: [...shell.keys()].filter(f => loaded.has(f)).length}));

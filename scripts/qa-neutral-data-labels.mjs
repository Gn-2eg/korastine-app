import fs from "node:fs";import assert from "node:assert/strict";
const app=fs.readFileSync("app.js","utf8"),mc=fs.readFileSync("mc.js","utf8");
assert.ok(app.includes('"موسم "+v.season+" · آخر تحديث "'));
assert.ok(mc.includes('مباريات من البطولات والمواسم المتاحة فقط.'));
assert.ok(mc.includes('"تقييمات اللاعبين"'));
assert.ok(!app.includes('"FotMob · موسم '));
assert.ok(!mc.includes("المصدر: FotMob")&&!mc.includes("تقييمات اللاعبين · FotMob"));
assert.ok(app.includes('d.source!=="FotMob"'));assert.ok(mc.includes('d.source==="FotMob"'));
console.log("NEUTRAL VISIBLE LABELS QA PASS; internal data identity preserved");
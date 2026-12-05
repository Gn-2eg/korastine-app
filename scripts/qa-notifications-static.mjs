/* Static guards for notifications: default tone unchanged, permission only asked from click handlers. */
import fs from "node:fs";
const app = fs.readFileSync("app.js", "utf8"), prefs = fs.readFileSync("ks-prefs.js", "utf8");
let fail = 0;
const t = (n, ok) => { if (!ok) fail++; console.log((ok ? "ok   " : "FAIL ") + n); };
t("classic beep path untouched in app.js", app.includes('o.type="sine";o.frequency.value=680;g.gain.value=.07;') && app.includes("o.stop(audio.currentTime+.3)"));
t("classic tone in ks-prefs is sine 680 / .07 / .3s", /else note\("sine", 680, 0, \.3, \.07\)/.test(prefs));
t("default tone and volume are classic/normal", /tone: TONES\[o\.tone\] \? o\.tone : "classic"/.test(prefs) && /vol: VOLS\[o\.vol\] \? o\.vol : "normal"/.test(prefs));
const calls = [...(app + prefs).matchAll(/requestPermission/g)].length;
t("requestPermission appears only at the two known click handlers", calls === 2);
t("no requestPermission at top level of ks-prefs (inside click handler)", /addEventListener\("click", function \(\) \{\s*try \{ var r = Notification\.requestPermission/.test(prefs));
t("no push subscription anywhere", !/pushManager|\.subscribe\(/.test(app + prefs + fs.readFileSync("sw.js", "utf8")));
t("sw has notificationclick", fs.readFileSync("sw.js", "utf8").includes('"notificationclick"'));
if (fail) process.exit(1);
console.log("notifications static: all passed");

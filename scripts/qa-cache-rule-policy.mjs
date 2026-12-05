import fs from "node:fs";import assert from "node:assert/strict";import {execFileSync} from "node:child_process";import {matchingRules,evaluate} from "./cache-rule-policy.mjs";
const spec=JSON.parse(fs.readFileSync("security/cloudflare/cache-rules.json","utf8")),headers=JSON.parse(fs.readFileSync("security/cloudflare/response-headers.json","utf8"));
const routes=["/","/login","/login/","/admin","/admin/","/about/","/scores/2026-12-05/","/sw.js","/admin/admin-sw.js","/app.js?v=239","/admin/js/ui.js","/app.css?v=190","/egypt-fixtures.json","/scoreboards-slim/20261205.json","/provider-data/eng.1.json","/logos/mirror-index.json","/api/match","/robots.txt","/sitemap.xml","/app-512.png","/logos/mirror/003e2c588dcda919354d3543.png","/logos/thumb-v2/003e2c588dcda919354d3543.webp","/logos/mirror/unknown.json"];
for(const path of routes){const u=new URL(path,"https://korastine.de5.net");const r=matchingRules(spec,u);assert.equal(r.length,1,path);const image=/\.(png|webp|jpg|jpeg|svg|ico|avif|woff|woff2)$/.test(u.pathname);assert.equal(r[0].cache_eligibility,image?"eligible":"bypass",path);if(!image&&(/\.(js|css|json|html)$/.test(u.pathname)||u.pathname.endsWith("/")||["/login","/admin","/robots.txt","/sitemap.xml"].includes(u.pathname))){const applied=headers.rules.filter(x=>evaluate(x.expression,{path:u.pathname,query:u.search.slice(1)}));assert.ok(applied.some(x=>/no-cache/.test(x.headers["cache-control"]||"")),path)}}
assert.equal(matchingRules(spec,new URL("https://unrelated.example/app-512.png")).length,0);
for(const path of execFileSync("git",["ls-files","logos/mirror","logos/thumb-v2"],{encoding:"utf8"}).trim().split("\n").filter(Boolean)){assert.match(path,/^logos\/(?:mirror\/[a-f0-9]{24}\.(png|jpg|webp)|thumb-v2\/[a-f0-9]{24}\.webp)$/);const r=matchingRules(spec,new URL(path,"https://korastine.de5.net"));assert.equal(r.length,1);assert.equal(r[0].name,"Immutable logo assets")}
for(const p of ["/login","/login/","/admin","/admin/"]){const r=headers.rules.filter(x=>evaluate(x.expression,{path:p}));assert.equal(r.filter(x=>x.headers["content-security-policy"]).length,1);assert.equal(r.filter(x=>x.headers["referrer-policy"]).at(-1).headers["referrer-policy"],"no-referrer")}
assert.ok(headers.rules.every(r=>!("cross-origin-opener-policy" in r.headers)&&!("cross-origin-resource-policy" in r.headers)));
const browserRule=headers.rules.find(r=>r.name==="Immutable successful logo browser cache");
assert.ok(browserRule);
for(const path of ["/logos/mirror/003e2c588dcda919354d3543.png","/logos/thumb-v2/003e2c588dcda919354d3543.webp"]){
 assert.equal(evaluate(browserRule.expression,{path,responseCode:200,mediaType:"image/webp"}),true);
 for(const responseCode of [301,304,404,500,526])assert.equal(evaluate(browserRule.expression,{path,responseCode}),false);
 assert.equal(evaluate(browserRule.expression,{path,responseCode:200,mediaType:"text/html"}),false);
 assert.equal(evaluate(browserRule.expression,{path,host:"unrelated.example"}),false);
}
for(const path of ["/","/app-512.png","/app.js","/app.css","/egypt-fixtures.json","/logos/mirror-index.json","/logos/mirror/file.json"])assert.equal(evaluate(browserRule.expression,{path}),false);
assert.equal(browserRule.headers["cache-control"],"public, max-age=31536000, immutable");
console.log("CACHE_RULE_EXPRESSION_POLICY_PASS");

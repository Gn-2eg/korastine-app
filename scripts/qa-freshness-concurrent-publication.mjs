import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {execFileSync} from "node:child_process";
import {checkConcurrent} from "./freshness-concurrent-publication.mjs";
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"ks-cas-"));
const git=(...a)=>execFileSync("git",a,{cwd:dir,encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();
function commit(name,content){const file=path.join(dir,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,content);git("add","--",name);git("commit","-m",name);return git("rev-parse","HEAD")}
try{
 git("init","-q");git("config","user.email","qa@example.invalid");git("config","user.name","QA");
 const base=commit("scoreboards/20261205.json","base");
 const seo=commit("scores/index.html","new page");
 const ui=commit("index.html","new UI");
 assert.deepEqual(checkConcurrent(base,seo,dir),["scores/index.html"]);
 assert.equal(checkConcurrent(base,ui,dir).length,2);
 const data=commit("egypt-fixtures.json","new observation");
 assert.throws(()=>checkConcurrent(base,data,dir),/Concurrent audited input change/);
 const scripts=commit("scripts/refresh.mjs","new code");
 assert.throws(()=>checkConcurrent(data,scripts,dir),/Concurrent audited input change/);
 assert.deepEqual(checkConcurrent(base,base,dir),[]);
 console.log("FRESHNESS_CONCURRENT_PUBLICATION_PASS");
}finally{fs.rmSync(dir,{recursive:true,force:true})}

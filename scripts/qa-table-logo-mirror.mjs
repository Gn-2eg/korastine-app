import fs from 'node:fs';
import assert from 'node:assert/strict';
import {normalizeTableLogos} from './table-logo-mirror.mjs';
const data=JSON.parse(fs.readFileSync('tables.json','utf8'));
const rows=data.leagues.egy.standings.flatMap(g=>g.rows);
for(const [name,path,old] of [['Future FC','logos/modern-sport.png','16431'],['Masr','logos/zed-fc.png','7520']]){
 const r=rows.find(x=>x.team===name);assert.ok(r);r.logo='https://media.api-sports.io/football/teams/'+old+'.png';
 assert.ok(fs.existsSync(path),path);
}
assert.equal(normalizeTableLogos(data),2);
assert.equal(rows.find(x=>x.team==='Future FC').logo,'logos/modern-sport.png');
assert.equal(rows.find(x=>x.team==='Masr').logo,'logos/zed-fc.png');
assert.equal(normalizeTableLogos(data),0);
fs.writeFileSync('tables.json',JSON.stringify(data)+'\n');
console.log('TABLE_LOGO_MIRROR_PASS');

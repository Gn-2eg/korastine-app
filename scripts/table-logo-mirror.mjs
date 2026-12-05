// Keep table images on the existing approved local logo origin.
import fs from 'node:fs';
export function normalizeTableLogos(data, exists=fs.existsSync) {
 const known=new Map([
  ['https://media.api-sports.io/football/teams/16431.png','logos/modern-sport.png'],
  ['https://media.api-sports.io/football/teams/7520.png','logos/zed-fc.png']
 ]);
 let changed=0;
 for(const group of data?.leagues?.egy?.standings||[]) for(const row of group.rows||[]) {
  const path=known.get(row.logo);
  if(path&&exists(path)){row.logo=path;changed++}
 }
 return changed;
}

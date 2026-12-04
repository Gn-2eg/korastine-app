import { heartbeat } from './guardian360-watchdog.mjs';
import assert from 'node:assert/strict';
export async function check({url,key,fetcher=fetch,now=Date.now()}) {
  if (!url || !key) throw new Error('Missing server-side configuration');
  const endpoint = new URL('/rest/v1/guardian_scan_runs',url);
  if(endpoint.protocol !== 'https:') throw new Error('HTTPS required');
  endpoint.search = new URLSearchParams({select:'received_at',order:'received_at.desc',limit:'1'}).toString();
  const response = await fetcher(endpoint,{headers:{apikey:key,Authorization:'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!response.ok) throw new Error('Heartbeat query failed: '+response.status);
  const rows=await response.json();
  if(!Array.isArray(rows)) throw new Error('Invalid heartbeat response');
  return heartbeat({now,latestReceivedAt:rows[0]?.received_at ?? null});
}
if(process.argv.includes('--self-test')){
 const stamp='2026-12-04T20:00:00Z';
 const now=Date.parse(stamp);
 const args={url:'https://example.invalid',key:'test',now};
 const result=await check({...args,fetcher:async()=>({ok:true,json:async()=>[{received_at:stamp}]})});
 assert.deepEqual(result,heartbeat({now,latestReceivedAt:stamp}));
 await assert.rejects(check({...args,fetcher:async()=>({ok:false,status:403})}),/403/);
 for(const [rows,state] of [[[],'missing'],[[{received_at:'2026-12-04T16:00:00Z'}],'stale'],[[{received_at:'bad'}],'unknown']]){
 assert.equal((await check({...args,fetcher:async()=>({ok:true,json:async()=>rows})})).state,state);
 }
 console.log('Heartbeat adapter tests passed');
}

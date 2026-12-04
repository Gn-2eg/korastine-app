import {reconcile} from './guardian360-watchdog.mjs';
import assert from 'node:assert/strict';
export function observe({previous,heartbeat,observedAt=Date.now()}){
 if(!['healthy','stale','missing','unknown'].includes(heartbeat?.state)) throw new Error('Invalid heartbeat state');
 if(heartbeat.state!=='healthy'&&!heartbeat.finding) throw new Error('Missing finding');
 return reconcile({previous,findings:heartbeat.finding?[heartbeat.finding]:[],scope:'watchdog',observedAt,complete:heartbeat.state!=='unknown'});
}
if(process.argv.includes('--self-test')){
 const finding={id:'KS-WATCHDOG-HEARTBEAT',code:'WATCHDOG',severity:'critical'};
 let r=observe({heartbeat:{state:'stale',finding},observedAt:1});
 assert.equal(r.events[0].type,'opened');
 r=observe({previous:r.state,heartbeat:{state:'stale',finding},observedAt:2});
 assert.equal(r.events.length,0);
 r=observe({previous:r.state,heartbeat:{state:'healthy',finding:null},observedAt:3});
 assert.equal(r.events[0].type,'resolved');
 r=observe({previous:r.state,heartbeat:{state:'missing',finding},observedAt:4});
 assert.equal(r.events[0].type,'reopened');
 console.log('Lifecycle integration passed');
}

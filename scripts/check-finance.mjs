// Run: node --test scripts/check-finance.mjs
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
const source=readFileSync(new URL('../tgcloud/lib/finance-core.js',import.meta.url),'utf8');
const {createEvent,summarize}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('Rates, split, reports, full payments and non-cash profit',()=>{
const events=[];let seq=0;
function add(action,data,day='2026-11-01'){const id='00000000-0000-4000-8000-'+String(++seq).padStart(12,'0');const e=createEvent({action,data,id},events,day);events.push(e);return e;}
for(const id of ['a','b','c','d','e'])add('staff',{id,name:id});
const example={group:'Kerob',projectId:'series',title:'Series',kind:'episode',season:1,episode:1,minutes:80,translators:['a','b','c'],voices:['a','d'],mixer:'e'};
const first=add('work',example);assert.equal(first.data.units,1);assert.equal(first.data.wages.reduce((a,w)=>a+w.cents,0),6800);
assert.throws(()=>add('work',example));
const long=add('work',{...example,episode:2,minutes:80.01,voices:['a','b','d']});assert.equal(long.data.units,2);assert.equal(long.data.wages.reduce((a,w)=>a+w.cents,0),15200);
const nc=add('work',{...example,group:'NC',projectId:'nc',voices:['a','b','d']});assert.equal(nc.data.wages.reduce((a,w)=>a+w.cents,0),7000);
const film=add('work',{...example,kind:'film',projectId:'film'});assert.equal(film.data.units,0);assert.equal(film.data.wages.reduce((a,w)=>a+w.cents,0),11000);assert.equal(film.data.wages.filter(w=>w.role==='translation').reduce((a,w)=>a+w.cents,0),5000);
assert.equal(summarize(events).totals.reported,0);
assert.throws(()=>add('report',{month:'2026-11',expectedCents:40000},'2026-11-30'));
add('report',{month:'2026-11',expectedCents:40000},'2026-12-01');assert.equal(summarize(events).totals.reported,40000);assert.equal(summarize(events).totals.received,0);
assert.throws(()=>add('receive',{month:'2026-11',expectedCents:20000},'2026-12-02'));
add('receive',{month:'2026-11',expectedCents:40000},'2026-12-02');assert.throws(()=>add('receive',{month:'2026-11',expectedCents:40000},'2026-12-02'));
const before=summarize(events),debt=before.staff.find(p=>p.id==='a').debt;assert.throws(()=>add('payout',{staffId:'a',expectedCents:debt-1},'2026-12-02'));add('payout',{staffId:'a',expectedCents:debt},'2026-12-02');assert.equal(summarize(events).totals.result,before.totals.result);assert.equal(summarize(events).staff.find(p=>p.id==='a').debt,0);
add('expense',{group:'NC',cents:300,note:'extra'},'2026-12-02');assert.equal(summarize(events).totals.result,before.totals.result-300);
});

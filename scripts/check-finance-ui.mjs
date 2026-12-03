import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
const read=p=>readFileSync(new URL('../dist/preview/finance/'+p,import.meta.url),'utf8');
const source=read('finance-core.js').replace('export const','const')+'\n'+read('finance.js').replace(/^import .*\n/,'');
function setup(demo){
 const nodes=new Map(),storage=new Map(),handlers={};
 const node=()=>({hidden:true,innerHTML:'',textContent:'',querySelectorAll:()=>[],addEventListener(){},setAttribute(){}});
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},addEventListener(type,fn){handlers[type]=fn}};
 for(const id of ['tabs','view','notice','mode','message','demo-controls','sample','reset','back'])document.getElementById(id);
 const context=vm.createContext({document,window:{addEventListener(){}},location:{search:demo?'?demo=1':''},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},URLSearchParams,crypto:webcrypto,Intl,Date,TextEncoder,Uint8Array,confirm:()=>true});
 vm.runInContext(source,context);
 return {nodes,storage,handlers,context};
}
test('Demo opens empty, sample and reset use isolated journal',async()=>{
 const {nodes,storage,context}=setup(true);
 await new Promise(r=>setImmediate(r));
 assert.match(nodes.get('view').innerHTML,/Накопительный банк/);
 assert.equal(storage.size,0);
 nodes.get('sample').onclick();
 assert.equal(JSON.parse(storage.get('nc-finance-demo-v1')).length,6);
 assert.equal(vm.runInContext('state.works.length',context),2);
 assert.equal(vm.runInContext('state.totals.accrued',context),12800);
 vm.runInContext("tab='reports';render()",context);
 assert.match(nodes.get('view').innerHTML,/2 зачётных серий/);
 nodes.get('reset').onclick();
 assert.equal(storage.size,0);
 assert.equal(vm.runInContext('state.works.length',context),0);
});
test('No finance display or storage without server permission',async()=>{
 const {nodes,storage}=setup(false);
 await new Promise(r=>setImmediate(r));
 assert.match(nodes.get('notice').innerHTML,/Серверная база пока недоступна/);
 assert.equal(nodes.get('tabs').hidden,true);
 assert.equal(storage.size,0);
});

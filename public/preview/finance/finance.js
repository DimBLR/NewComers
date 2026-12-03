import {summarize,createEvent,previousMonth} from './finance-core.js';
const $=id=>document.getElementById(id), demo=new URLSearchParams(location.search).get('demo')==='1', key='nc-finance-demo-v1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const usd=c=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'USD',minimumFractionDigits:2}).format((c||0)/100);
const day=()=>new Date(Date.now()+3*3600000).toISOString().slice(0,10);
const month=()=>day().slice(0,7);
let events=[],state=null,tab='overview',selectedMonth=month(),reportMonth=previousMonth(day()),busy=false,pending=null,ready=false;
const message=s=>{$('message').textContent=s;};
const money=(c,sign=false)=>'<span class="'+(sign?(c<0?'negative':c>0?'positive':''):'')+'">'+esc(usd(c))+'</span>';
const options=(arr,blank='')=>(blank?'<option value="">'+esc(blank)+'</option>':'')+arr.map(([v,l])=>'<option value="'+esc(v)+'">'+esc(l)+'</option>').join('');
const groups=()=>options([['Kerob','Kerob'],['NC','NewComers (NC)']]);
const staffOptions=(blank='')=>options(state.staff.map(p=>[p.id,p.name]),blank);
const label=(title,field,wide=false)=>'<label'+(wide?' class="wide"':'')+'>'+title+field+'</label>';
const table=(headers,rows)=>'<div class="table-wrap"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const empty=t=>'<div class="empty">'+esc(t)+'</div>';
const workName=w=>esc(w.title)+(w.kind==='film'?' · фильм':' · С'+w.season+' / '+w.episode);
const staffName=id=>state.staff.find(p=>p.id===id)?.name||id;
const form=(id,content,caption)=>'<form id="'+id+'"><div class="fields">'+content+'</div><div class="actions"><button class="gold" type="submit">'+caption+'</button></div></form>';
const panel=(title,body)=>'<section class="panel"><h2>'+title+'</h2>'+body+'</section>';
const metric=(title,value,note,sign=false)=>'<div class="metric"><span>'+title+'</span><strong>'+money(value,sign)+'</strong><span>'+note+'</span></div>';
function loadDemo(){const raw=localStorage.getItem(key);events=raw?JSON.parse(raw):[];if(!Array.isArray(events))throw Error('Некорректная тестовая база');state=summarize(events);}
function call(name,input={}){return new Promise((resolve,reject)=>window.Telegram.WebApp.Serverless.call(name,input,(err,result)=>err?reject(err):resolve(result)));}
async function refresh(){if(demo)loadDemo();else state=await call('getFinance');}
function overview(){
 const t=state.totals,m=state.monthly.find(x=>x.month===selectedMonth);
 const z={seriesUnits:0,reported:0,received:0,accrued:0,expenses:0,result:0};
 const rows=['Kerob','NC','total'].map(g=>{const v=m?.[g]||z;return [g==='total'?'<b>Итого</b>':g,String(v.seriesUnits),money(v.reported),money(v.received),money(v.accrued),money(v.expenses),money(v.result,true)];});
 return '<div class="metrics">'+metric('Накопительный банк',t.result,'По поданным отчётам за всё время',true)+metric('Получено от спонсора',t.received,'Фактические поступления')+metric('Долг исполнителям',t.debt,'Все невыплаченные начисления')+metric('Свободные средства',t.receivedNet,'Получено минус начисления и расходы',true)+'</div>'+
 panel('Результат за месяц','<div class="row"><label>Месяц<input type="month" id="month" value="'+esc(selectedMonth)+'"></label><span class="muted">USD</span></div>'+table(['Направление','Серии','Отчёт','Получено','Начислено','Расходы','Результат'],rows))+
 panel('История по месяцам',state.monthly.length?table(['Месяц','Kerob','NC','Итого','Получено'],[...state.monthly].reverse().map(m=>[esc(m.month),money(m.Kerob.result,true),money(m.NC.result,true),money(m.total.result,true),money(m.total.received)])):empty('Пока нет внесённых работ.'))+
 panel('Движение денег',table(['Начислено','Выплачено','Долг','Остаток денег'],[[money(t.accrued),money(t.paid),money(t.debt),money(t.cash,true)]]));
}
function works(){
 const fields=label('Направление','<select name="group">'+groups()+'</select>')+label('Тип','<select name="kind"><option value="episode">Серия</option><option value="film">Фильм</option></select>')+label('Название проекта','<input required name="title" maxlength="170" list="titles"><datalist id="titles">'+[...new Set(state.works.map(w=>w.title))].map(t=>'<option value="'+esc(t)+'">').join('')+'</datalist>',true)+
 '<div class="wide fields" id="episode-fields">'+label('Сезон','<input required name="season" type="number" min="0" max="999" value="1">')+label('Серия','<input required name="episode" type="number" min="1" max="10000" value="1">')+label('Длительность, минут','<input required name="minutes" type="number" min="0.01" max="1440" step="any" value="45">',true)+'</div>'+
 label('Переводчики (можно несколько)','<select required name="translators" multiple>'+staffOptions()+'</select>')+label('Актёры (можно несколько)','<select required name="voices" multiple>'+staffOptions()+'</select>')+label('Сведение','<select required name="mixer">'+staffOptions('Выберите исполнителя')+'</select>',true)+label('Примечание','<textarea name="note" maxlength="1000" rows="2"></textarea>',true);
 const history=state.works.length?[...state.works].reverse().map(w=>'<details><summary><b>'+workName(w)+'</b> · '+esc(w.group)+' · '+esc(w.day)+' · '+money(w.wages.reduce((a,x)=>a+x.cents,0))+'</summary>'+table(['Исполнитель','Работа','Начислено'],w.wages.map(x=>[esc(staffName(x.staffId)),{translation:'Перевод',voice:'Озвучка',mix:'Сведение'}[x.role],money(x.cents)]))+(w.note?'<p>'+esc(w.note)+'</p>':'')+'</details>').join(''):empty('Работ пока нет.');
 return '<div class="grid">'+panel('Внести выполненную работу',state.staff.length?form('work-form',fields,'Сохранить работу')+'<div class="estimate" id="estimate">Выберите исполнителей для расчёта.</div>':'<p>Сначала добавьте исполнителей.</p><button class="gold" data-tab="staff">Добавить исполнителей</button>')+panel('Выполненные работы',history)+'</div>';
}
function staff(){
 const rows=state.staff.map(p=>[esc(p.name),money(p.accrued),money(p.paid),money(p.debt),p.debt?'<button data-payout="'+esc(p.id)+'">Выплачено</button>':'<span class="positive">Нет долга</span>']);
 return panel('Добавить исполнителя',form('staff-form',label('Имя','<input required name="name" maxlength="120">',true),'Добавить'))+panel('Начисления и выплаты',rows.length?table(['Исполнитель','Начислено','Получено','Остаток',''],rows):empty('Исполнителей пока нет.'))+panel('История выплат',state.payments.length?table(['Дата','Исполнитель','Сумма'],[...state.payments].reverse().map(p=>[esc(p.day),esc(staffName(p.staffId)),money(p.cents)])):empty('Выплат пока нет.'));
}
function reports(){
 const r=state.reports.find(r=>r.month===reportMonth),units=state.works.filter(w=>w.day.slice(0,7)===reportMonth).reduce((a,w)=>a+w.units,0);
 return panel('Единый отчёт спонсору','<label>Отчётный месяц<input type="month" id="report-month" max="'+previousMonth(day())+'" value="'+esc(reportMonth)+'"></label><div class="estimate">'+(r?'Отчёт уже подан: '+money(r.cents):units+' зачётных серий × $100 = '+money(units*10000))+'</div><div class="actions"><button class="gold" id="submit-report" '+(r||!units||reportMonth>=month()?'disabled':'')+'>Отчёт подан</button></div><p class="muted">Один отчёт за оба направления. Доход фиксируется только после подачи.</p>')+
 panel('Отчёты и поступления',state.reports.length?table(['Месяц','Серии','Сумма','Подан','Оплачен',''],[...state.reports].reverse().map(r=>[esc(r.month),String(r.units),money(r.cents),esc(r.submittedDay),r.paidDay?esc(r.paidDay):'Ожидается',r.paidDay?'':'<button data-receive="'+esc(r.month)+'">Получено полностью</button>'])):empty('Отчётов пока нет.'));
}
function expenses(){return panel('Дополнительный расход',form('expense-form',label('Направление','<select name="group">'+groups()+'</select>')+label('Сумма, USD','<input required name="amount" type="number" min="0.01" step="0.01" max="10000000">')+label('Назначение','<textarea required name="note" rows="2" maxlength="1000"></textarea>',true),'Внести расход'))+panel('История расходов',state.expenses.length?table(['Дата','Направление','Назначение','Сумма'],[...state.expenses].reverse().map(e=>[esc(e.day),esc(e.group),esc(e.note),money(e.cents)])):empty('Расходов пока нет.'));}
function render(){
 if(!state)return;
 $('tabs').hidden=false;
 for(const b of $('tabs').querySelectorAll('button'))b.setAttribute('aria-selected',String(b.dataset.tab===tab));
 $('view').innerHTML=({overview,works,staff,reports,expenses}[tab])();
 if(tab==='works'&&$('work-form')){const f=$('work-form');f.addEventListener('input',()=>estimate(f));f.addEventListener('change',()=>estimate(f));estimate(f);}
 if(busy)for(const b of $('view').querySelectorAll('button'))b.disabled=true;
 if(demo)$('sample').disabled=events.length>0;
}
async function projectId(title){
 const normalized=title.trim().normalize('NFKC').toLocaleLowerCase('ru').replace(/\s+/g,' ');
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(normalized));
 return 'title-'+Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
function workData(f,id){const d=new FormData(f);return {group:d.get('group'),kind:d.get('kind'),projectId:id,title:d.get('title'),season:Number(d.get('season')),episode:Number(d.get('episode')),minutes:Number(d.get('minutes')),translators:d.getAll('translators'),voices:d.getAll('voices'),mixer:d.get('mixer'),note:d.get('note')};}
function estimate(f){
 const film=f.elements.kind.value==='film';$('episode-fields').hidden=film;
 for(const field of $('episode-fields').querySelectorAll('input'))field.disabled=film;
 const d=workData(f,'estimate');const n=d.voices.length,tr=d.translators.length;
 if(!n||!tr||!d.mixer||(!film&&(!d.minutes||d.group==='Kerob'&&n<2))){$('estimate').textContent='Выберите всех исполнителей для расчёта.';return;}
 const mult=film?1:d.minutes>80?2:1,translation=(film?5000:3000)*mult,voice=(film?2000:d.group==='NC'?1000:n===2?1400:1200)*mult,mix=(film?2000:1000)*mult;
 $('estimate').textContent='Перевод: '+usd(translation)+' · Озвучка: '+n+' × '+usd(voice)+' · Сведение: '+usd(mix)+' · Всего начислений: '+usd(translation+voice*n+mix)+(mult===2?' · Двойная серия':'');
}
async function write(action,data){
 if(!ready||busy)return;
 const request=JSON.stringify({action,data});
 if(pending&&pending.request!==request){message('Сначала повторите предыдущую операцию с теми же данными.');return;}
 pending??={request,input:{id:crypto.randomUUID(),action,data}};
 busy=true;message('Сохранение…');
 const buttons=[...$('view').querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
 let committed=false;
 try{
   if(demo){loadDemo();const e=createEvent(pending.input,events,day());localStorage.setItem(key,JSON.stringify([...events,e]));}
   else await call('writeFinance',pending.input);
   committed=true;pending=null;await refresh();message(demo?'Сохранено в тестовой базе.':'Сохранено на сервере.');render();
 }catch(e){if(demo)pending=null;message(committed?'Операция сохранена, но обновление данных не удалось. Перезагрузите страницу.':String(e?.message||e||'Не удалось подтвердить сохранение.'));}
 finally{busy=false;if(committed&&state)render();else buttons.forEach(b=>b.disabled=false);}
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b||busy)return;
 if(b.dataset.tab){tab=b.dataset.tab;message('');render();}
 if(b.dataset.payout){const p=state.staff.find(p=>p.id===b.dataset.payout);if(p&&confirm('Подтвердить, что '+p.name+' получил(а) всю сумму '+usd(p.debt)+'?'))await write('payout',{staffId:p.id,expectedCents:p.debt});}
 if(b.dataset.receive){const r=state.reports.find(r=>r.month===b.dataset.receive);if(r&&confirm('Подтвердить получение '+usd(r.cents)+' за '+r.month+'?'))await write('receive',{month:r.month,expectedCents:r.cents});}
 if(b.id==='submit-report'){const units=state.works.filter(w=>w.day.slice(0,7)===reportMonth).reduce((a,w)=>a+w.units,0);if(confirm('Подтвердить подачу отчёта на '+usd(units*10000)+'?'))await write('report',{month:reportMonth,expectedCents:units*10000});}
});
document.addEventListener('change',e=>{if(e.target.id==='month'){selectedMonth=e.target.value;render();}if(e.target.id==='report-month'){reportMonth=e.target.value;render();}});
document.addEventListener('submit',async e=>{
 e.preventDefault();const f=e.target,d=new FormData(f);if(busy)return;
 if(f.id==='staff-form'){const name=String(d.get('name')).trim();if(state.staff.some(p=>p.name.toLocaleLowerCase('ru')===name.toLocaleLowerCase('ru'))){message('Исполнитель с таким именем уже есть.');return;}const id='staff-'+(await projectId(name)).slice(6);await write('staff',{id,name});}
 if(f.id==='work-form')await write('work',workData(f,await projectId(String(d.get('title')))));
 if(f.id==='expense-form')await write('expense',{group:d.get('group'),cents:Math.round(Number(d.get('amount'))*100),note:d.get('note')});
});
$('reset').onclick=()=>{if(!demo||busy||!confirm('Удалить только тестовые финансовые данные в этом браузере?'))return;localStorage.removeItem(key);pending=null;loadDemo();message('Тестовая база очищена.');render();};
$('sample').onclick=()=>{if(!demo||busy)return;try{loadDemo();if(events.length)return;const sample=[],date=previousMonth(day())+'-15';const add=(action,data)=>sample.push(createEvent({id:crypto.randomUUID(),action,data},sample,date));for(const [id,name] of [['a','Тестовый переводчик'],['b','Тестовый актёр 1'],['c','Тестовый актёр 2'],['d','Тестовый звукорежиссёр']])add('staff',{id,name});for(const group of ['Kerob','NC'])add('work',{group,projectId:'demo-'+group.toLowerCase(),title:'Тестовый сериал '+group,kind:'episode',season:1,episode:1,minutes:45,translators:['a'],voices:['b','c'],mixer:'d'});localStorage.setItem(key,JSON.stringify(sample));loadDemo();selectedMonth=previousMonth(day());tab='overview';message('Добавлены только вымышленные тестовые работы.');render();}catch(e){message(String(e.message||e));}};
async function init(){
 if(ready)return;
 $('mode').textContent=demo?'ДЕМО · ЛОКАЛЬНО':'СЕРВЕР';
 if(demo){$('back').href='../?admin=demo';$('notice').textContent='Демонстрация: данные только в этом браузере. Не используйте для реального финансового учёта.';$('demo-controls').hidden=false;try{await refresh();ready=true;render();}catch(e){message(String(e.message||e));}return;}
 const app=window.Telegram?.WebApp;
 if(!app?.initData||!app.Serverless?.call){$('notice').innerHTML='Серверная база пока недоступна. <a href="?demo=1">Открыть тестовую админку →</a>';return;}
 try{await refresh();ready=true;$('notice').textContent='Закрытый серверный учёт. Записи фиксируют фактически выполненные работы и платежи.';render();}catch{$('notice').textContent='Нет подтверждённого доступа администратора или сервер не развёрнут.';}
}
window.addEventListener('studio-sdk',init);init();

import {db,EndpointError} from 'sdk';
import {financeEvents} from '../schema.js';
import {requireAdmin,readJournal,studioDay} from '../lib/finance-access.js';
import {createEvent} from '../lib/finance-core.js';

// Retry only on a journal revision collision; recompute under the latest state.
// No client-supplied prices, actor IDs, dates or partial payouts are trusted.
export default async function writeFinance(input,ctx){
  const actor=await requireAdmin(ctx);
  if(!input||typeof input.id!=='string'||input.id.length!==36)throw new EndpointError('Некорректный идентификатор операции');
  const request=JSON.stringify({action:input.action,data:input.data});
  if(request.length>30000)throw new EndpointError('Слишком большой запрос');
  for(let attempt=0;attempt<5;attempt++){
    const rows=await readJournal();
    const existing=rows.find(r=>r.id===input.id);
    if(existing){
      if(existing.actor!==actor||existing.request!==request)throw new EndpointError('Идентификатор уже использован');
      return {id:existing.id,revision:existing.revision};
    }
    let event;
    try{event=createEvent(input,rows,studioDay());}catch(e){throw new EndpointError(e.message);}
    const revision=(rows.at(-1)?.revision||0)+1;
    const result=await db.insert(financeEvents).values({revision,id:event.id,day:event.day,actor,action:event.action,request,payload:JSON.stringify(event.data)}).onConflictDoNothing().run();
    if(result.rowsAffected===1)return {id:event.id,revision};
  }
  throw new EndpointError('Данные обновились. Повторите тот же запрос.');
}

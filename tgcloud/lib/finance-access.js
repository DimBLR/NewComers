import {db,EndpointError} from 'sdk';
import {eq,asc} from 'sdk/db';
import {admins,financeEvents} from '../schema.js';

export async function requireAdmin(ctx){
  const user=ctx.initData?.user?.id;
  const actor=user?await db.select().from(admins).where(eq(admins.userId,user)).get():null;
  if(!actor)throw new EndpointError('Доступ только для администратора');
  return user;
}
export async function readJournal(){
  const rows=await db.select().from(financeEvents).orderBy(asc(financeEvents.revision)).all();
  return rows.map(row=>({...row,data:JSON.parse(row.payload)}));
}
export function studioDay(){return new Date(Date.now()+3*3600000).toISOString().slice(0,10);}

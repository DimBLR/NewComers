import {db} from 'sdk';
import {eq} from 'sdk/db';
import {admins,catalogProjects} from '../schema.js';
export default async function getCatalog(input,ctx){
 const user=ctx.initData?.user?.id;
 const actor=user?await db.select().from(admins).where(eq(admins.userId,user)).get():null;
 const rows=await db.select().from(catalogProjects).all();
 return {editable:Boolean(actor),projects:rows.map(row=>JSON.parse(row.payload))};
}

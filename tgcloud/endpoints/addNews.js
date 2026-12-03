import {db,EndpointError} from 'sdk';
import {eq} from 'sdk/db';
import {admins,announcements} from '../schema.js';

export default async function addNews(input, ctx) {
  const actor = await db.select().from(admins).where(eq(admins.userId,ctx.initData.user.id)).get();
  if (!actor) throw new EndpointError('Доступ только для редактора');
  const {id,title,body} = input;
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id) ||
      typeof title !== 'string' || !title.trim() || title.length > 160 ||
      typeof body !== 'string' || body.length > 3000) throw new EndpointError('Проверьте поля публикации');
  const day = new Date(Date.now()+3*3600000).toISOString().slice(0,10);
  await db.insert(announcements).values({id,title:title.trim(),body:body.trim(),date:day}).onConflictDoNothing().run();
  return {id};
}

import {db,EndpointError} from 'sdk';
import {eq} from 'sdk/db';
import {admins,publishedProjects} from '../schema.js';

export default async function addProject(input, ctx) {
  const actor = await db.select().from(admins).where(eq(admins.userId,ctx.initData.user.id)).get();
  if (!actor) throw new EndpointError('Доступ только для редактора');
  const {id,name,genre,status,description,releaseDay,publishEvent} = input;
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id) ||
      typeof name !== 'string' || !name.trim() || name.length > 170 ||
      !['Сериал','Фильм','Аниме'].includes(genre) ||
      !['Анонсирован','В работе','Завершён'].includes(status) ||
      typeof description !== 'string' || description.length > 2000 ||
      typeof releaseDay !== 'string' || typeof publishEvent !== 'boolean')
    throw new EndpointError('Проверьте поля проекта');
  if (releaseDay) {
    const value = new Date(releaseDay+'T12:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(releaseDay) || !Number.isFinite(value.getTime()) ||
        value.toISOString().slice(0,10) !== releaseDay) throw new EndpointError('Проверьте дату');
  }
  const eventDay = publishEvent ? new Date(Date.now()+3*3600000).toISOString().slice(0,10) : '';
  await db.insert(publishedProjects).values({id,name:name.trim(),genre,status,description,releaseDay,eventDay}).onConflictDoNothing().run();
  return {id};
}

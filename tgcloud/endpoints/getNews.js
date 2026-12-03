import {db} from 'sdk';
import {desc,eq} from 'sdk/db';
import {admins,announcements,publishedProjects} from '../schema.js';

export default async function getNews(input, ctx) {
  const actor = await db.select().from(admins).where(eq(admins.userId,ctx.initData.user.id)).get();
  const news = await db.select().from(announcements).orderBy(desc(announcements.date)).all();
  const projects = await db.select().from(publishedProjects).all();
  return {editable:Boolean(actor), news, projects};
}

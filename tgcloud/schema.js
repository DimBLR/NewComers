import {table, integer, text} from 'sdk/db';

export const admins = table('studio_admins', {
  userId: integer('user_id').primaryKey()
});
export const announcements = table('studio_news', {
  id: text('id').primaryKey(),
  date: text('day').notNull(),
  title: text('title').notNull(),
  body: text('body').notNull()
});

export const publishedProjects = table('studio_projects', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  genre: text('genre').notNull(),
  status: text('status').notNull(),
  description: text('description').notNull(),
  releaseDay: text('release_day').notNull(),
  eventDay: text('event_day').notNull()
});

// Public portfolio overrides; private accounting is separate.
export const catalogProjects = table('studio_catalog_projects', {
  id: text('id').primaryKey(),
  payload: text('payload').notNull()
});

// Private append-only finance journal. A unique revision serializes concurrent writes.
export const financeEvents = table('studio_finance_events', {
  revision: integer('revision').primaryKey(),
  id: text('id').notNull().unique(),
  day: text('day').notNull(),
  actor: integer('actor').notNull(),
  action: text('action').notNull(),
  request: text('request').notNull(),
  payload: text('payload').notNull()
});

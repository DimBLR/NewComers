import {requireAdmin,readJournal} from '../lib/finance-access.js';
import {summarize} from '../lib/finance-core.js';
export default async function getFinance(input,ctx){
  await requireAdmin(ctx);
  const events=await readJournal();
  return {currency:'USD',scale:100,revision:events.at(-1)?.revision||0,...summarize(events)};
}

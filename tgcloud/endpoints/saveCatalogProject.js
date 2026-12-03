import {db,EndpointError} from 'sdk';
import {eq} from 'sdk/db';
import {admins,catalogProjects} from '../schema.js';
const str=(v,max)=>typeof v==='string'&&v.length<=max;
const fail=()=>{throw new EndpointError('Проверьте поля проекта');};
export default async function saveCatalogProject(input,ctx){
 const user=ctx.initData?.user?.id;
 const actor=user?await db.select().from(admins).where(eq(admins.userId,user)).get():null;
 if(!actor)throw new EndpointError('Доступ только для редактора');
 const {id,name,ru,type,year,description,poster,seasons}=input||{};
 if(!str(id,120)||!/^[a-z0-9-]+$/.test(id)||!str(name,170)||!name.trim()||!str(ru,170)||!ru.trim()||!['Сериал','Аниме','Фильм'].includes(type)||!str(year,20)||!str(description,4000)||!str(poster,1000)||(poster&&!/^https:\/\/[a-z0-9.-]+(?:[:/][^\s"'<>]*)?$/i.test(poster))||!Array.isArray(seasons)||!seasons.length||seasons.length>100||(type==='Фильм'&&seasons.length!==1))fail();
 const numbers=new Set();
 const clean=seasons.map(s=>{
 if(!s||!Number.isInteger(s.number)||(type==='Фильм'?s.number!==0:s.number<1||s.number>999)||numbers.has(s.number)||!['Не заказан','Анонсирован','В работе','Озвучен'].includes(s.status)||!['none','sponsored','collection'].includes(s.funding)||!str(s.sponsor,100)||!str(s.premiere,80)||!str(s.trailer,11)||(s.trailer&&!/^[A-Za-z0-9_-]{11}$/.test(s.trailer))||!Array.isArray(s.episodes)||s.episodes.length>1000)fail();
 numbers.add(s.number);
 const seen=new Set();
 const episodes=s.episodes.map(e=>{if(!e||!Number.isInteger(e.n)||e.n<1||e.n>10000||seen.has(e.n)||!str(e.date,10)||(e.date&&!/^\d{2}\.\d{2}\.\d{4}$/.test(e.date)))fail();if(e.date){const iso=e.date.split('.').reverse().join('-'),d=new Date(iso+'T12:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==iso)fail();}seen.add(e.n);return {n:e.n,date:e.date};});
 return {number:s.number,status:s.status,funding:s.funding,sponsor:s.funding==='sponsored'?s.sponsor.trim():'',premiere:s.premiere,trailer:s.trailer,episodes};
 });
 const payload=JSON.stringify({id,name:name.trim(),ru:ru.trim(),type,year,description,poster,trailer:'',seasons:clean});
 if(payload.length>200000)fail();
 await db.insert(catalogProjects).values({id,payload}).onConflictDoUpdate({target:catalogProjects.id,set:{payload}}).run();
 return {id};
}

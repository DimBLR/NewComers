const {projects, videos: releases, schedule, news, team} = JSON.parse(document.getElementById("portal-data").textContent);
const dialog = document.querySelector('dialog');
function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function poster(item) {
  const img = el('img');
  img.src = 'art/' + item.id + '.jpg';
  img.alt = '';
  img.loading = 'lazy';
  return img;
}
function card(item, featured = false) {
  const button = el('button', '', featured ? 'card feature' : 'card');
  button.append(poster(item), el('span',item.group,'category'),el('span',item.name,'title'));
  button.onclick = () => {
    document.querySelector('#details').replaceChildren(poster(item),el('p',item.group),el('h2',item.name),
      el('p','Перевод и озвучка: NewComers Studio. Оригинальные материалы принадлежат их правообладателям.'));
    dialog.showModal();
  };
  return button;
}
function projectCard(project) {
  const button = el('button','','project');
  const image = project.image ? el('img') : el('span',project.name,'poster-type');
  if (project.image) { image.src = 'art/'+project.image+'.jpg'; image.loading = 'lazy'; }
  image.alt = '';
  button.dataset.name = project.name;
  button.dataset.genre = project.genre;
  button.append(image,el('strong',project.name),el('small',project.genre));
  button.onclick = () => {
    const detail = image.cloneNode(true);
    detail.className = 'portrait';
    const banner = el('div','','detail-banner');
    banner.append(detail,el('h2',project.name));
    const about = el('section','','detail-section');
    about.append(el('h3','О проекте'),el('p',[project.genre,project.status].filter(Boolean).join(' · ')),el('p',project.description || 'Перевод и озвучка: NewComers Studio.'));
    const cast = el('section','','detail-section');
    cast.append(el('h3','Актёрский состав'),el('p','Состав проекта пока не опубликован.'));
    const dates = el('section','','detail-section');
    dates.append(el('h3','Расписание'),el('p',project.releaseDay ? 'Озвучка: '+project.releaseDay : 'Дата озвучки пока не объявлена.'));
    const link = el('a','Календарь релизов ›','action'); link.href='#schedule'; link.onclick=()=>dialog.close(); dates.append(link);
    document.querySelector('#details').replaceChildren(banner,about,cast,dates);
    dialog.showModal();
  };
  return button;
}
let allProjects = [...projects];
let heroIndex = 0;
function filterCatalog() {
  const query = document.getElementById('project-search').value.toLocaleLowerCase('ru').trim();
  const genre = document.getElementById('project-genre').value || '';
  let count = 0;
  for (const button of document.getElementById('projects').children) {
    button.hidden = !button.dataset.name.toLocaleLowerCase('ru').includes(query) || (genre !== '' && button.dataset.genre !== genre);
    if (!button.hidden) count++;
  }
  document.getElementById('no-projects').hidden = count !== 0;
}
function renderHero() {
  const item = allProjects[heroIndex];
  const art = document.getElementById('hero-art');
  art.replaceChildren();
  if (item?.image) {
    for (const cls of ['hero-blur','hero-picture']) {
      const image = el('img','',cls); image.src='art/'+item.image+'.jpg'; image.alt=''; art.append(image);
    }
  }
  document.getElementById('hero-title').textContent = item?.name || 'Наши работы';
  document.getElementById('hero-caption').textContent = item ? [item.genre,item.status,'NewComers Studio'].filter(Boolean).join(' · ') : 'Перевод и многоголосая озвучка';
  document.getElementById('hero-open').disabled = !item;
  document.getElementById('hero-open').onclick = () => { if(item) projectCard(item).onclick(); };
  const dots = document.getElementById('hero-dots');
  dots.replaceChildren(...allProjects.map((p,i)=>{
    const dot = el('button','','hero-dot'); dot.type='button'; dot.setAttribute('aria-label',p.name); dot.setAttribute('aria-pressed',String(i===heroIndex));
    dot.onclick=()=>{heroIndex=i;renderHero()}; return dot;
  }));
  for(const id of ['hero-prev','hero-next']) document.getElementById(id).disabled=allProjects.length<2;
}
function moveHero(step){if(allProjects.length){heroIndex=(heroIndex+step+allProjects.length)%allProjects.length;renderHero()}}
document.getElementById('hero-prev').onclick=()=>moveHero(-1);
document.getElementById('hero-next').onclick=()=>moveHero(1);
document.getElementById('project-search').oninput=filterCatalog;
document.getElementById('project-genre').onchange=filterCatalog;
function renderProjects(items) {
  allProjects = items;
  heroIndex = Math.min(heroIndex,Math.max(0,items.length-1));
  for (const id of ['showcase','projects']) {
    const list = id === 'showcase' ? items.slice(0,6) : items;
    document.getElementById(id).replaceChildren(...list.map(projectCard));
  }
  renderHero(); filterCatalog();
}
renderProjects(projects);
for (const id of ['feed','works','home-videos']) {
  (id==='home-videos'?releases.slice(0,3):releases).forEach(item => document.getElementById(id).append(card(item)));
}
const amount = document.querySelector('#amount');
const receipt = document.querySelector('#receipt');
const presets = document.querySelector('.presets');
function updateAmount() {
  for (const button of presets.children) button.setAttribute('aria-pressed',String(button.value === amount.value));
  receipt.textContent = '';
}
for (const value of [100,250,500,1000]) {
  const button = el('button',value+' ★');
  button.type = 'button';
  button.value = String(value);
  button.onclick = () => { amount.value = button.value; updateAmount(); };
  presets.append(button);
}
amount.oninput = updateAmount;
document.querySelector('#anon').onchange = updateAmount;
document.querySelector('#support-form').onsubmit = event => {
  event.preventDefault();
  receipt.textContent = 'Пример: '+amount.value+' ★ · '+(document.querySelector('#anon').checked ? 'анонимно' : 'с именем участника')+'.';
};
updateAmount();
const format = new Intl.DateTimeFormat('ru',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
function dateRow(item, full) {
  const row = el(full ? 'div' : 'li', '', 'date');
  const time = el('time', format.format(new Date(item.date+'T12:00:00Z')));
  time.dateTime = item.date;
  row.append(el('strong',item.title+' · Сезон '+item.season+' · Серия '+item.episode),time);
  return row;
}
schedule.sort((a,b) => a.date.localeCompare(b.date));
schedule.forEach(item => document.querySelector('#dates').append(dateRow(item,false)));
let studioDates = [];
function updateNext() {
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Minsk'}).format(new Date());
  const nextStudio = document.getElementById('next-studio');
  const first = studioDates.find(project => project.releaseDay >= today);
  const sameDay = first ? studioDates.filter(project => project.releaseDay === first.releaseDay) : [];
  nextStudio.hidden = !first;
  nextStudio.querySelector('div').replaceChildren(...sameDay.map(project =>
    el('p',project.name+' · '+format.format(new Date(project.releaseDay+'T12:00:00Z')))
  ));
  const upcoming = schedule.find(item => item.date >= today);
  document.querySelector('#next').replaceChildren(upcoming ? dateRow(upcoming,true) : el('p','Новые даты пока не объявлены.'));
}
function renderNews(extra = []) {
const ordered = [...extra,...news].sort((a,b) => b.date.localeCompare(a.date));
for (const [id, entries] of [['recent-news',ordered.slice(0,3)],['all-news',ordered]]) {
  const box = document.getElementById(id);
  box.replaceChildren();
  for (const item of entries) {
    const row = el('article','','newsrow');
    const stamp = el('time',format.format(new Date(item.date+'T12:00:00Z')));
    stamp.dateTime = item.date;
    row.append(stamp,el('strong',item.title));
    if (item.body) row.append(el('p',item.body));
    box.append(row);
  }
}
 }
renderNews();
const counts = document.getElementById('counts');
for (const [number,caption] of [[projects.length,'Проекты'],[releases.length,'Видео в портфолио']]) {
  const stat = el('div'); stat.append(el('strong',String(number)),el('span',caption)); counts.append(stat);
}
const teamBox = document.getElementById('team-info');
teamBox.append(el('h2',team.name),el('p',team.summary));
for (const person of team.members) teamBox.append(el('h3',person.name),el('p',person.role));
const homeTeam = document.getElementById('home-team');
if (!team.members.length) homeTeam.append(el('p','Профили участников пока не опубликованы.'));
else {
  homeTeam.className='team-strip';
  for(const person of team.members.slice(0,6)){
    const entry=el('div','','team-person');
    entry.append(el('span',person.name.charAt(0),'avatar'),el('strong',person.name),el('small',person.role));
    homeTeam.append(entry);
  }
}
function route() {
  const key = location.hash.slice(1);
  const active = [...document.querySelectorAll('[data-view]')].some(section => section.dataset.view === key) ? key : 'home';
  document.querySelectorAll('[data-view]').forEach(section => section.hidden = section.dataset.view !== active);
  document.querySelectorAll('nav a').forEach(link => link.setAttribute('aria-current',link.hash === '#'+active ? 'page' : 'false'));
  updateNext();
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
document.addEventListener('visibilitychange',updateNext);
route();
window.Telegram?.WebApp?.ready();

function callStudio(name, input = {}) {
  return new Promise((resolve,reject) => window.Telegram.WebApp.Serverless.call(name,input,(err,result) => err ? reject(err) : resolve(result)));
}
async function syncStudio() {
  const app = window.Telegram?.WebApp;
  if (!app?.initData || !app.Serverless?.call) return;
  try {
    const result = await callStudio('getNews');
    const all = [...result.projects,...projects.filter(project=>!result.projects.some(p=>p.id===project.id))];
    renderProjects(all);
    counts.querySelector('strong').textContent = String(all.length);
    studioDates = result.projects.filter(project => project.releaseDay).sort((a,b)=>a.releaseDay.localeCompare(b.releaseDay));
    updateNext();
    const list = document.getElementById('studio-dates');
    list.replaceChildren();
    if (studioDates.length) list.append(el('h2','Даты озвучки'));
    for (const project of studioDates) list.append(el('p',project.name+' · '+format.format(new Date(project.releaseDay+'T12:00:00Z'))));
    const events = result.projects.filter(project=>project.eventDay).map(project=>({date:project.eventDay,title:'В каталоге: '+project.name}));
    renderNews([...result.news,...events]);
    document.getElementById('project-editor').hidden = !result.editable;
    document.getElementById('news-editor').hidden = !result.editable;
  } catch {
    document.getElementById('news-editor').hidden = true;
    document.getElementById('project-editor').hidden = true;
  }
}
let submission;
const newsForm = document.getElementById('news-form');
newsForm.oninput = () => { submission = undefined; };
newsForm.onsubmit = async event => {
  event.preventDefault();
  const button = newsForm.querySelector('button');
  const result = newsForm.querySelector('output');
  button.disabled = true;
  try {
    submission ??= {id:crypto.randomUUID(), ...Object.fromEntries(new FormData(newsForm))};
    await callStudio('addNews',submission);
    submission = undefined;
    newsForm.reset();
    await syncStudio();
    result.textContent = 'Новость опубликована';
  } catch {
    result.textContent = 'Не удалось подтвердить публикацию. Повторите попытку.';
  } finally { button.disabled = false; }
};
function startStudio() {
  const app = window.Telegram?.WebApp;
  const start = app?.initDataUnsafe?.start_param;
  if (!location.hash && ['home','works','schedule','feed','team','support'].includes(start)) location.hash = start;
  syncStudio();
}
window.addEventListener('studio-sdk',startStudio);
startStudio();

const projectForm = document.getElementById('project-form');
let projectSubmission;
projectForm.oninput = () => { projectSubmission = undefined; };
projectForm.onsubmit = async event => {
  event.preventDefault();
  const button = projectForm.querySelector('button');
  const output = projectForm.querySelector('output');
  button.disabled = true;
  try {
    projectSubmission ??= {...Object.fromEntries(new FormData(projectForm)),id:crypto.randomUUID(),publishEvent:projectForm.elements.publishEvent.checked};
    await callStudio('addProject',projectSubmission);
    projectSubmission = undefined;
    projectForm.reset();
    await syncStudio();
    output.textContent = 'Проект сохранён';
  } catch {
    output.textContent = 'Не удалось подтвердить сохранение. Повторите попытку.';
  } finally { button.disabled = false; }
};

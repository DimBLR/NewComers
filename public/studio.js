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
  if (project.image) image.src = 'art/'+project.image+'.jpg';
  image.alt = '';
  button.append(image,el('strong',project.name),el('small',project.genre));
  button.onclick = () => {
    const detail = image.cloneNode(true);
    detail.className = 'portrait';
    document.querySelector('#details').replaceChildren(detail,el('h2',project.name),el('p',[project.genre,project.status,project.releaseDay].filter(Boolean).join(' · ')),el('p',project.description));
    dialog.showModal();
  };
  return button;
}
for (const id of ['showcase','projects']) {
  (id === 'showcase' ? projects.slice(0, 2) : projects).forEach(item => document.getElementById(id).append(projectCard(item)));
}
for (const id of ['feed','works']) {
  releases.forEach(item => document.getElementById(id).append(card(item)));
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
    const all = [...result.projects,...projects];
    for (const id of ['showcase','projects']) {
      const items = id === 'showcase' ? all.slice(0,2) : all;
      document.getElementById(id).replaceChildren(...items.map(projectCard));
    }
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

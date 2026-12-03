const releases = [
  {id:'PowkB_Mc8Uw', group:'Star Citizen · Галактический привод', name:'Anvil Liberator'},
  {id:'SLn0A0nRHkM', group:'Star Citizen · Галактический привод', name:'RSI Galaxy'},
  {id:'YXFQtGQ3MKQ', group:'Squadron 42', name:'Сказ о том, как блогеры в «Сквадрон» играли'}
];
const dates = ['2026-10-16','2026-10-23','2026-10-30','2026-11-06','2026-11-13','2026-11-20','2026-11-27','2026-12-04','2026-12-11','2026-12-18'];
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
const projects = [
  {name:'Blade Runner 2099', image:'blade-runner', genre:'Сериал'},
  {name:'Bleach: TYBW', image:'bleach', genre:'Аниме'}
];
function projectCard(project) {
  const button = el('button','','project');
  const image = el('img');
  image.src = 'art/'+project.image+'.jpg';
  image.alt = '';
  button.append(image,el('strong',project.name),el('small',project.genre));
  button.onclick = () => {
    const detail = image.cloneNode();
    detail.className = 'portrait';
    document.querySelector('#details').replaceChildren(detail,el('h2',project.name),el('p',project.genre));
    dialog.showModal();
  };
  return button;
}
for (const id of ['showcase','projects']) {
  projects.forEach(item => document.getElementById(id).append(projectCard(item)));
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
function dateRow(day, index, full) {
  const row = el(full ? 'div' : 'li','','date');
  const time = el('time',format.format(new Date(day+'T12:00:00Z')));
  time.dateTime = day;
  row.append(el('strong',(full ? 'Tulsa King · ' : '')+'Серия '+(index+1)),time);
  return row;
}
dates.forEach((day,i) => document.querySelector('#dates').append(dateRow(day,i,false)));
function updateNext() {
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Minsk'}).format(new Date());
  const i = dates.findIndex(day => day >= today);
  document.querySelector('#next').replaceChildren(i < 0 ? el('p','Новые даты пока не объявлены.') : dateRow(dates[i],i,true));
}
function route() {
  const key = location.hash.slice(1);
  const active = ['works','schedule','feed','team'].includes(key) ? key : 'home';
  document.querySelectorAll('[data-view]').forEach(section => section.hidden = section.dataset.view !== active);
  document.querySelectorAll('nav a').forEach(link => link.setAttribute('aria-current',link.hash === '#'+active ? 'page' : 'false'));
  updateNext();
  window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
document.addEventListener('visibilitychange',updateNext);
route();
window.Telegram?.WebApp?.ready();

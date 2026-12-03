// Exercise the published bundle with the same catalog consumed by the browser.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { parseHTML } = require('linkedom');
const { document } = parseHTML(fs.readFileSync('dist/index.html','utf8'));
const location = { hash: '' };
const window = { addEventListener(){}, scrollTo(){} };
const context = {window, document, location, Intl, Date};
const source = [...document.querySelectorAll('script')].at(-1).textContent;
vm.runInNewContext(source,context);
const catalog = JSON.parse(document.getElementById('portal-data').textContent);
assert.equal(document.querySelectorAll('#projects button').length,catalog.projects.length);
assert.equal(document.querySelectorAll('#works button').length,catalog.videos.length);
assert.equal(document.querySelectorAll('#dates li').length,catalog.schedule.length);
assert.equal(document.querySelectorAll('#all-news article').length,catalog.news.length);
assert.ok(document.getElementById('news-editor').hidden);
assert.equal(document.getElementById('hero-title').textContent,catalog.projects[0].name);
if(catalog.projects.length>1){
  document.getElementById('hero-next').onclick();
  assert.equal(document.getElementById('hero-title').textContent,catalog.projects[1].name);
  document.getElementById('hero-prev').onclick();
  assert.equal(document.getElementById('hero-title').textContent,catalog.projects[0].name);
}
const search=document.getElementById('project-search');
search.value='no-match-123';search.oninput();
assert.equal(document.querySelectorAll('#projects button:not([hidden])').length,0);
assert.equal(document.getElementById('no-projects').hidden,false);
search.value='';search.oninput();
assert.equal(document.querySelectorAll('#projects button:not([hidden])').length,catalog.projects.length);
for (const section of document.querySelectorAll('[data-view]')) {
  location.hash = '#'+section.dataset.view;
  vm.runInNewContext('route()',context);
  assert.deepEqual([...document.querySelectorAll('[data-view]:not([hidden])')],[section]);
}
document.querySelector('.presets button:last-child').onclick();
document.getElementById('support-form').onsubmit({preventDefault(){}});
assert.match(document.getElementById('receipt').textContent,/1000/);

async function checkStudioDates() {
  const next = document.getElementById('next-studio');
  assert.ok(next.hidden);
  const projects = [
    {name:'Архив',releaseDay:'2000-01-01'},
    {name:'Позже',releaseDay:'2099-01-02'},
    {name:'Первый выпуск',releaseDay:'2099-01-01'},
    {name:'Второй выпуск',releaseDay:'2099-01-01'}
  ];
  window.Telegram = {WebApp:{initData:'test', Serverless:{
    call(name,input,done) { done(null,{projects,news:[],editable:false}); }
  }}};
  await vm.runInNewContext('syncStudio()',context);
  assert.equal(next.hidden,false);
  assert.match(next.textContent,/Первый выпуск/);
  assert.match(next.textContent,/Второй выпуск/);
  assert.doesNotMatch(next.textContent,/Позже|Архив/);
  projects.length = 0;
  await vm.runInNewContext('syncStudio()',context);
  assert.ok(next.hidden);
}
checkStudioDates().catch(error => { console.error(error); process.exitCode = 1; });

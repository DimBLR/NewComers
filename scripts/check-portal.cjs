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
for (const section of document.querySelectorAll('[data-view]')) {
  location.hash = '#'+section.dataset.view;
  vm.runInNewContext('route()',context);
  assert.deepEqual([...document.querySelectorAll('[data-view]:not([hidden])')],[section]);
}
document.querySelector('.presets button:last-child').onclick();
document.getElementById('support-form').onsubmit({preventDefault(){}});
assert.match(document.getElementById('receipt').textContent,/1000/);

// Быстрая проверка локального прототипа. Нужен только Node.js.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const file = (name) => path.join(__dirname, '..', name);
const read = (name) => fs.readFileSync(file(name), 'utf8');
const html = read('index.html');
const css = read('styles.css');
const data = read('data.js');
const js = read('shared.js');
const catalog = read('catalog.html');
const profile = read('organization.html');
for (const [page, entry] of [
  [html, 'interactions.js'],
  [catalog, 'catalog.js'],
  [profile, 'organization.js'],
]) {
  new vm.Script([data, js, read(entry)].join('\n'), { filename: entry });
  assert.match(page, /<meta name="robots" content="noindex"/);
  assert.deepEqual(Array.from(page.matchAll(/<script src="([^"]+)"/g), m => m[1]),
    ['data.js', 'shared.js', entry]);
}
const { site, findList, catalogResults, rating, organizationLink } = vm.runInNewContext(
  data + '\n' + js + '\n({ site, findList, catalogResults, rating, organizationLink })',
  { URLSearchParams }, { timeout: 2000 },
);
const { categories, organizations, guides } = site;

function slugSet(rows) {
  const keys = new Set();
  for (const { slug } of rows) {
    assert.match(slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(!keys.has(slug), 'Повтор slug ' + slug);
    keys.add(slug);
  }
  return keys;
}
const cats = slugSet(categories);
const orgs = slugSet(organizations);
slugSet(guides);
for (const o of organizations) {
  assert.ok(cats.has(o.category), 'Неизвестная категория у ' + o.slug);
  const validAge = Number.isInteger(o.minAge) && Number.isInteger(o.maxAge) &&
    2 <= o.minAge && o.minAge <= o.maxAge && o.maxAge <= 10;
  assert.ok(validAge, 'Возраст у ' + o.slug);
  assert.ok(Number.isInteger(o.monthlyPriceRub) && o.monthlyPriceRub >= 0, 'Цена у ' + o.slug);
  assert.equal(typeof o.freeTrial, 'boolean', 'Пробное занятие у ' + o.slug);
}
for (const g of guides) {
  for (const slug of g.members) assert.ok(orgs.has(slug), g.slug + ' → нет организации ' + slug);
}
assert.ok(
  site.demo && [...organizations, ...guides].every((o) => o.demo && o.published === false),
  'Проверьте статус демоданных',
);
assert.ok(organizations.every((o) => o.phoneE164 === null), 'У демозаписи есть номер для звонка');
assert.match(html, /<meta\b(?=[^>]*name="robots")(?=[^>]*content="[^"]*noindex)[^>]*>/i);
assert.match(html, /<script\b[^>]*src="data\.js"[\s\S]*?<script\b[^>]*src="interactions\.js"/);

// Проверяем связи именно статической разметки текущего прототипа.
const links = Array.from(html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi), ([, attrs, body]) => ({
  attrs: Object.fromEntries(Array.from(attrs.matchAll(/([\w-]+)="([^"]*)"/g), m => [m[1], m[2]])),
  body: body.replace(/\s+/g, ' '),
}));
function checkCards(rows, key, prefix) {
  const group = links.filter(a => key in a.attrs);
  assert.equal(group.filter(a => a.attrs.id?.startsWith(prefix)).length, rows.length, prefix);
  for (const a of group) {
    const item = rows[a.attrs[key]];
    assert.ok(item, key + '=' + a.attrs[key]);
    const href = key === 'data-cat' ? 'catalog.html#category=' + item.slug :
      'blog/' + (item.topic ? item.topic + '/' : '') + item.slug + '/index.html';
    assert.equal(a.attrs.href, href);
  }
  rows.forEach((item, i) => {
    const card = group.find(a => a.attrs.id === prefix + i);
    assert.equal(card?.attrs[key], String(i), 'Индекс карточки ' + item.slug);
    if (key === 'data-cat') {
      assert.match(card.body, /<svg\b[^>]*class="cat-icon"/, 'Нет иконки ' + item.slug);
      assert.doesNotMatch(card.body, /<img\b/, 'Фото на плитке ' + item.slug);
      assert.ok(item.image && item.imageAlt, 'Фото для страницы ' + item.slug);
    } else {
      assert.match(card.body, /<img\b/, 'Нет изображения ' + item.slug);
    }
    assert.ok(card.body.includes(item.cardTitle ?? item.name), 'Заголовок ' + item.slug);
    if (item.excerpt) assert.ok(card.body.includes(item.excerpt), 'Анонс ' + item.slug);
  });
}
checkCards(categories, 'data-cat', 'cat');
checkCards(guides, 'data-guide', 'story');
categories.forEach((c, i) => {
  assert.equal(c.countForms.length, 3, c.slug);
  const n = findList(c, '', 0).length;
  const prefix = n === 0 ? 'Нет групп' : n + ' ';
  assert.ok(html.includes('id="n' + i + '">' + prefix), 'Начальный счётчик ' + c.slug);
});
const resources = new Set([
  ...categories.map((c) => c.image),
  ...organizations.map(o => o.photo).filter(Boolean),
  ...Array.from((html + catalog + profile).matchAll(/\b(?:src|href)="([^"#]+)(?:#[^"]*)?"/g), m => m[1]),
  ...Array.from(css.matchAll(/url\(\s*['"]?([^'")\s]+)/g), m => m[1]),
]);
for (const name of resources) assert.ok(fs.existsSync(file(name)), 'Нет файла ' + name);

const examples = [
  ['', 3, ['pervyy-pas', 'topotushki', 'v-ritme', 'notki', 'pyatnyshko']],
  ['танцы', 3, ['topotushki', 'v-ritme']],
  ['танцам', 3, ['topotushki', 'v-ritme']],
  ['футболу', 6, ['kruto', 'pervyy-pas', 'myach-v-igre']],
  ['пению', 3, ['notki']],
  ['рисованию', 3, ['pyatnyshko']],
  ['шахматы', 2, []],
  ['футбол', 6, ['kruto', 'pervyy-pas', 'myach-v-igre']],
  ['роботы', 7, ['vintik', 'kod-i-kolesa']],
  ['танцы', 10, ['shag-vpered']],
  ['  КОД  и колеса ', 0, ['kod-i-kolesa']],
  ['ИЗО', 3, ['pyatnyshko']],
  ['футбол центр', 0, ['kruto', 'pervyy-pas']],
];
assert.equal(findList(null, '', 0).length, organizations.length);
for (const [q, age, expected] of examples) {
  const actual = Array.from(findList(null, q, age), o => o.slug);
  assert.deepEqual(actual.sort(), [...expected].sort(), JSON.stringify({ q, age }));
}
console.log('OK · категорий ' + categories.length + ', организаций ' + organizations.length +
  ', подборок ' + guides.length + ', ресурсов ' + resources.size + ', проверок поиска ' + (examples.length + 1));
assert.match(html, /id="all-categories" href="catalog\.html"/);
assert.match(html, /href="blog\/index\.html" class="blog-entry">Весь блог/);
for (const page of [html, catalog]) {
  const select = page.match(/<select\b[^>]*id="age"[^>]*>([\s\S]*?)<\/select>/);
  assert.ok(select, 'Возраст выбирается из списка');
  const ages = Array.from(select[1].matchAll(/<option value="(\d*)"/g), m => m[1]);
  assert.deepEqual(ages, ['', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
}
const presets = Array.from(catalog.matchAll(/data-min="(\d*)" data-max="(\d*)"/g),
  ([, min, max]) => ({ min, max }));
assert.equal(presets.length, 7);
assert.deepEqual(presets[0], { min: '', max: '' });
for (const { min, max } of presets) {
  const expected = organizations.filter(o =>
    o.monthlyPriceRub >= Number(min) && (!max || o.monthlyPriceRub <= Number(max)));
  assert.deepEqual(catalogResults({ min, max }), expected, 'Цена ' + min + '–' + max);
}
console.log('OK · общий каталог, списки возраста и варианты цены');
const filterExamples = [
  [{age: '3'}, ['pervyy-pas', 'topotushki', 'v-ritme', 'notki', 'pyatnyshko']],
  [{category: 'futbol', min: '1500', max: '2000'}, ['pervyy-pas']],
  [{category: 'futbol', min: '2500', max: '3000'}, ['kruto']],
  [{category: 'futbol', age: '6', trial: 'yes'}, ['kruto', 'pervyy-pas']],
  [{category: 'futbol', age: '6', trial: 'no'}, ['myach-v-igre']],
  [{min: '0', max: '0'}, ['myach-v-igre', 'peshka']],
  [{category: 'tantsy', min: '1800', max: '2400', sort: 'high'}, ['v-ritme', 'topotushki']],
  [{category: 'tantsy', age: '3', trial: 'no'}, ['v-ritme']],
  [{category: 'shakhmaty', age: '2'}, []],
  [{category: 'robototekhnika', age: '7', max: '2000'}, ['vintik']],
  [{q: 'центр', category: 'futbol', sort: 'low'}, ['pervyy-pas', 'kruto']],
  [{category: 'risovanie', min: '2000'}, ['teplyy-tsvet']],
  [{category: 'penie', age: '2'}, ['notki']],
];
for (const [filters, expected] of filterExamples) {
  assert.deepEqual(Array.from(catalogResults(filters), o => o.slug), expected, JSON.stringify(filters));
}
assert.equal(catalogResults({}).length, organizations.length);
assert.equal(catalogResults({trial: 'yes'}).length, organizations.filter(o => o.freeTrial).length);
for (const o of organizations) {
  assert.ok(o.firstVisit && o.program && o.description, 'Наполнение ' + o.slug);
  assert.ok(o.focus && o.skills && o.groupSize > 0 && o.level && o.included.length >= 3, 'Программа ' + o.slug);
  const link = new URL(organizationLink(o), 'file:///index.html');
  assert.equal(link.pathname, '/organization.html');
  assert.equal(link.searchParams.get('id'), o.slug);
  assert.ok(o.reviews.length >= 2 && o.reviews.length <= 3, 'Отзывы ' + o.slug);
  assert.ok(o.reviews.every(r => r.author && r.text && [4, 5].includes(r.score)), o.slug);
  assert.equal(new Set(o.reviews.map(r => r.score)).size, 2);
  assert.ok(['4,3', '4,5', '4,7'].includes(rating(o)), 'Рейтинг ' + o.slug);
  if (o.photo) assert.ok(o.photoAlt, 'Нет описания для ' + o.photo);
}
console.log('OK · каталог, ' + filterExamples.length + ' сочетаний фильтров, сброс, описания и фото');

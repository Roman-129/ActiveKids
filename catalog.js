const filters = $('refine');
const fields = filters.elements;
const sort = $('sort');
const priceOptions = filters.querySelectorAll('input[name="price-range"]');
const minPrice = fields.namedItem('min');
const maxPrice = fields.namedItem('max');
const mobile = matchMedia('(max-width: 859px)');
let term = '';

for (const cat of cats) $('category').add(new Option(cat.name, cat.slug));

function readFilters() {
  const params = new URLSearchParams(location.hash.slice(1));
  filters.reset();
  for (const key of ['age', 'category', 'min', 'max', 'trial']) {
    if (params.has(key)) fields.namedItem(key).value = params.get(key);
  }
  term = (params.get('q') || '').slice(0, 120);
  sort.value = params.get('sort') || '';
  renderCatalog();
  const selected = $('org-' + params.get('focus'));
  if (selected) {
    selected.scrollIntoView({ block: 'center', behavior: 'instant' });
    selected.querySelector('.more').focus({ preventScroll: true });
  }
}

function buildCard(o, options) {
  const card = $('card').content.firstElementChild.cloneNode(true);
  const part = (selector) => card.querySelector(selector);
  const img = organizationPhoto(o);
  img.loading = 'lazy';
  part('.org-photo').append(img);
  part('h2').textContent = o.name;
  part('.org-category').textContent = cats.find((c) => c.slug === o.category).name;
  part('.org-age').textContent = ages(o);
  if (!o.freeTrial) {
    part('.org-trial').textContent = 'Нет бесплатного пробного';
    part('.org-trial').classList.add('unavailable');
  }
  part('.org-summary').textContent = o.focus;
  const score = part('.card-rating');
  score.textContent = rating(o);
  score.setAttribute('aria-label', 'Оценка ' + rating(o) + ' из 5 по демонстрационным отзывам');
  part('.org-location span').textContent = o.district + ' · ' + o.address;
  part('.org-time span').textContent = o.schedule;
  const cost = part('.org-price');
  if (o.monthlyPriceRub === 0) cost.textContent = 'Бесплатно';
  else cost.append(o.monthlyPriceRub.toLocaleString('ru-RU') + ' ₽', el('span', ' / мес.'));
  const more = part('.more');
  more.setAttribute('aria-label', 'Подробнее о «' + o.name + '»');
  more.href = organizationLink(o, options);
  card.id = 'org-' + o.slug;
  return card;
}

const plural = new Intl.PluralRules('ru');
function amount(n) {
  const forms = { one: 'организация', few: 'организации' };
  return n + ' ' + (forms[plural.select(n)] || 'организаций');
}
function renderCatalog() {
  const { min, max, category, age, trial } = Object.fromEntries(new FormData(filters));
  const wrongOrder = min !== '' && max !== '' && Number(min) > Number(max);
  const error = $('price-error');
  const invalidPrice = !minPrice.validity.valid || !maxPrice.validity.valid;
  error.hidden = !(invalidPrice || wrongOrder);
  error.textContent = invalidPrice ? 'Укажите целую сумму от 0 ₽.' :
    wrongOrder ? 'Цена «До» должна быть не меньше цены «От».' : '';
  $('apply').disabled = !error.hidden;
  for (const option of priceOptions) {
    option.checked = error.hidden && min === option.dataset.min && max === option.dataset.max;
  }
  const name = cats.find((c) => c.slug === category)?.name || 'Все занятия';
  const heading = name + ' в Йошкар-Оле';
  $('catalog-title').textContent = heading;
  document.title = heading + ' · АктивКидс';
  $('remove-term').hidden = !term;
  $('remove-term').textContent = 'Поиск «' + term + '»  ×';
  $('remove-term').setAttribute('aria-label', 'Удалить запрос «' + term + '»');
  const n = [age, category, min || max, trial].filter(Boolean).length;
  $('toggle-label').textContent = 'Фильтры' + (n ? ' · ' + n : '');
  $('reset-filters').disabled = !n && !term && !sort.value && error.hidden;
  const options = { age, category, min, max, trial, q: term, sort: sort.value };
  const rows = error.hidden ? catalogResults(options) : [];
  $('total').textContent = error.hidden ? amount(rows.length) : 'Проверьте цену';
  $('apply').textContent = 'Показать результаты (' + rows.length + ')';
  const empty = $('empty-results');
  empty.hidden = rows.length > 0;
  empty.querySelector('h2').textContent = error.hidden ? 'Занятий по этим условиям нет' : 'Проверьте цену';
  empty.querySelector('p').textContent = error.hidden ?
    'Попробуйте другой возраст, категорию или цену.' : error.textContent;
  $('listing').replaceChildren(...rows.map((o) => buildCard(o, options)));
  if (error.hidden) {
    // В файле можно менять фрагмент адреса без перезагрузки и без записи каждого клика в историю.
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(options)) if (value) params.set(key, value);
    if (params.toString() !== location.hash.slice(1)) history.replaceState(null, '', '#' + params);
  }
}

function expandFilters(expanded) {
  $('filters').hidden = mobile.matches && !expanded;
  $('toggle-filters').setAttribute('aria-expanded', String(expanded));
}
function toResults() {
  expandFilters(false);
  if (mobile.matches) $('toggle-filters').focus({ preventScroll: true });
  $('catalog-title').scrollIntoView({ block: 'start', behavior: 'instant' });
}
function resetFilters() {
  filters.reset();
  sort.value = '';
  term = '';
  renderCatalog();
  toResults();
}
function updateList() {
  renderCatalog();
  if (!mobile.matches && $('listing').getBoundingClientRect().top < 0) {
    $('catalog-title').scrollIntoView({ block: 'start', behavior: 'instant' });
  }
}
$('toggle-filters').onclick = () => expandFilters($('filters').hidden);
mobile.addEventListener('change', () => expandFilters(false));
filters.addEventListener('input', (event) => {
  const input = event.target;
  if (input.name === 'price-range') {
    minPrice.value = input.dataset.min;
    maxPrice.value = input.dataset.max;
  }
  updateList();
});
filters.onsubmit = (e) => {
  e.preventDefault();
  if ($('price-error').hidden) toResults();
};
$('reset-filters').onclick = $('clear-results').onclick = resetFilters;
$('remove-term').onclick = () => {
  term = '';
  updateList();
};
sort.onchange = updateList;
window.addEventListener('hashchange', readFilters);
window.addEventListener('pageshow', (e) => {
  if (e.persisted) readFilters();
});
expandFilters(false);
readFilters();

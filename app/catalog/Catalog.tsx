'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { activityAgeText, ageLabel, ageOptions, catalogCategories, countLabel, filterParams, getCatalogResults, parseFilters,
  sectionPath, type ActivityRow, type Filters } from '../../lib/catalog-format';
import { pagePath } from '../../lib/site-paths';
import { Icon } from '../components/Icons';

const emptyFilters: Filters = {};
const prices = ['Бесплатно', 'До 1 500 ₽', '1 500–2 000 ₽', '2 000–2 500 ₽', '2 500–3 000 ₽', 'От 3 000 ₽'];

function CatalogCard({ row, options }: { row: ActivityRow; options: string }) {
  const query = new URLSearchParams(options);
  query.set('from', 'catalog');
  const labels = catalogCategories.flatMap((category) => {
    const slugs = row.listing[category.slug];
    if (!slugs) return [];
    return slugs.length ? category.subcategories.filter((sub) => slugs.includes(sub.slug)).map((sub) => sub.name) : [category.name];
  });
  return <article className="org-card activity-card" id={`org-${row.slug}`}>
    <div className="org-body">
      <p className="activity-category">{labels.join(' · ')}</p>
      <h2>{row.activity}</h2>
      <p className="org-summary">{row.name}</p>
      <div className="org-tags"><span className={row.ages.length ? 'org-age' : 'org-trial unavailable'}>{activityAgeText(row)}</span></div>
      {row.address && <p className="org-location"><Icon name="pin" /><span>{row.address}</span></p>}
      <div className="org-bottom"><span className="activity-price">Цену уточняйте</span>
        <a className="more" aria-label={`Подробнее о занятии «${row.activity}», ${row.name}${row.address ? ', ' + row.address : ''}`}
          href={`${pagePath(sectionPath(row.slug))}?${query}`}>Подробнее <Icon name="arrow" /></a>
      </div>
    </div>
  </article>;
}

export function Catalog({ rows, initial = emptyFilters }: { rows: ActivityRow[]; initial?: Filters }) {
  const [filters, setFilters] = useState<Filters>(initial);
  const [expanded, setExpanded] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const listing = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef('');
  const { age = '', category = '', q = '', subcategory = '' } = filters;
  const { visible, counts } = getCatalogResults(filters, rows);
  const selected = catalogCategories.find((item) => item.slug === category);
  const selectedSubs = subcategory.split(',').filter(Boolean);
  const filterCount = Number(!!age) + Number(!!category) + selectedSubs.length;
  const options = filterParams(filters).toString();

  useEffect(() => {
    const mobile = matchMedia('(max-width: 859px)');
    const restore = () => {
      const params = new URLSearchParams(location.hash ? location.hash.slice(1) : location.search);
      pendingFocus.current = params.get('focus') || '';
      setFilters(parseFilters(params, initial));
    };
    const close = () => setExpanded(false);
    restore();
    window.addEventListener('hashchange', restore);
    window.addEventListener('pageshow', restore);
    mobile.addEventListener('change', close);
    return () => {
      window.removeEventListener('hashchange', restore);
      window.removeEventListener('pageshow', restore);
      mobile.removeEventListener('change', close);
    };
  }, [initial]);

  useEffect(() => {
    const slug = pendingFocus.current;
    if (!slug) return;
    const card = document.getElementById('org-' + slug);
    if (!card) return;
    pendingFocus.current = '';
    card.scrollIntoView({ block: 'center', behavior: 'instant' });
    card.querySelector('a')?.focus({ preventScroll: true });
  }, [filters]);

  function update(next: Filters) {
    setFilters(next);
    const params = filterParams(next);
    if (initial.category && !next.category) params.set('category', '');
    history.replaceState(history.state, '', location.pathname + (params.size ? `#${params}` : ''));
    if (!matchMedia('(max-width: 859px)').matches && (listing.current?.getBoundingClientRect().top ?? 0) < 0) {
      title.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }

  function showResults(event?: FormEvent) {
    event?.preventDefault();
    setExpanded(false);
    title.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    if (matchMedia('(max-width: 859px)').matches) toggle.current?.focus({ preventScroll: true });
  }

  function reset() {
    update({});
    showResults();
  }

  return <main id="catalog">
    <a className="home-link" href={pagePath('/#search')}><Icon name="back" /> На главную</a>
    <div className="catalog-heading"><h1 ref={title} id="catalog-title">{selected?.name || 'Все занятия'} в Йошкар-Оле</h1>
      <span id="total" role="status">{countLabel(visible.length, ['занятие', 'занятия', 'занятий'])}</span></div>
    <div className="catalog-body">
      <div className="catalog-tools">
        <button className="mobile-btn" id="toggle-filters" type="button" ref={toggle} aria-expanded={expanded} aria-controls="filters" onClick={() => setExpanded(!expanded)}>
          <Icon name="filters" /><span id="toggle-label">Фильтры{filterCount ? ` · ${filterCount}` : ''}</span>
        </button>
        <label className="sort-control"><Icon name="sort" /><select id="sort" aria-label="Сортировать занятия" disabled defaultValue="">
          <option value="">По умолчанию</option><option value="low">Сначала дешевле</option><option value="high">Сначала дороже</option>
          <option value="popular">По популярности</option><option value="rating">По рейтингу</option>
        </select><ChevronIcon /></label>
      </div>
      <aside id="filters" aria-label="Фильтры каталога" data-expanded={expanded}>
        <form id="refine" autoComplete="off" onSubmit={showResults}>
          <div className="filter-head"><h2><Icon name="filters" /> Фильтры</h2>
            <button id="reset-filters" type="button" disabled={!filterCount && !q} onClick={reset}>Сбросить</button></div>
          <label className="filter-group"><span>Возраст ребёнка</span><span className="category-select">
            <select name="age" id="age" value={age} onChange={(event) => update({ ...filters, age: event.target.value })}>
              <option value="">Любой возраст</option>{ageOptions.map((value) => <option key={value} value={value}>{ageLabel(value)}</option>)}
            </select><ChevronIcon /></span></label>
          <label className="filter-group"><span>Категория</span><span className="category-select">
            <select name="category" id="category" value={category} onChange={(event) => update({ ...filters, category: event.target.value, subcategory: '' })}>
              <option value="">Все категории</option>{catalogCategories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
            </select><ChevronIcon /></span></label>
          {!!selected?.subcategories.length && <fieldset className="subcategory-filter">
            <legend>Подкатегории</legend>
            <div>{selected.subcategories.map((item) => {
              const checked = selectedSubs.includes(item.slug);
              const count = counts[item.slug] ?? 0;
              return <label className="price-option" key={item.slug}>
                <input type="checkbox" name="subcategory" value={item.slug} checked={checked} disabled={!count && !checked}
                  onChange={(event) => {
                    const next = event.target.checked ? [...selectedSubs, item.slug] : selectedSubs.filter((slug) => slug !== item.slug);
                    update({ ...filters, subcategory: next.join(',') });
                  }} />
                <span>{item.name} <span className="subcategory-count">({count})</span></span>
              </label>;
            })}</div>
          </fieldset>}
          <fieldset disabled aria-describedby="price-note"><legend>Цена в месяц, ₽</legend>
            <p className="filter-note" id="price-note">Информация уточняется</p>
            <div className="price-pair"><label>От<input type="number" aria-label="Цена от" placeholder="0" /></label>
              <label>До<input type="number" aria-label="Цена до" placeholder="∞" /></label></div>
            <div className="price-presets" role="group" aria-label="Диапазоны цены в месяц, ₽">
              {prices.map((label) => <label className="price-option" key={label}><input type="radio" name="price-range" /><span>{label}</span></label>)}
            </div>
          </fieldset>
          <fieldset disabled aria-describedby="trial-note"><legend>Бесплатное пробное занятие</legend>
            <p className="filter-note" id="trial-note">Информация уточняется</p><div className="filter-choices">
              {['Да', 'Нет'].map((label) => <button type="button" className="price-option trial-option" key={label}>{label}</button>)}
            </div>
          </fieldset>
          <button className="btn mobile-btn" id="apply" type="submit">Показать результаты ({visible.length})</button>
        </form>
      </aside>
      <section className="results" aria-label="Занятия">
        {q && <button id="remove-term" type="button" aria-label={`Удалить запрос «${q}»`} onClick={() => update({ ...filters, q: '' })}>Поиск «{q}» ×</button>}
        <div id="listing" ref={listing}>{visible.map((row) => <CatalogCard key={row.slug} row={row} options={options} />)}</div>
        {!visible.length && <div id="empty-results"><Icon name="search" /><h2>Занятий по этим условиям нет</h2>
          <p>Попробуйте другой возраст или категорию.</p><button id="clear-results" className="btn" type="button" onClick={reset}>Сбросить фильтры</button>
        </div>}
      </section>
    </div>
  </main>;
}

function ChevronIcon() {
  return <svg className="line-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>;
}

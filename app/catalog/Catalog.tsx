'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Category, Organization } from '../../lib/content';
import { ageLabel, ageOptions, countLabel, filterParams, getResults, parseFilters, sectionPath } from '../../lib/catalog-format';
import type { Filters } from '../../lib/catalog-format';
import { pagePath } from '../../lib/site-paths';
import { Icon } from '../components/Icons';
import { Picture } from '../components/Picture';

export type CatalogRow = Pick<Organization, 'slug' | 'name' | 'category' | 'minAge' | 'maxAge' | 'focus' | 'district' |
  'address' | 'monthlyPriceRub' | 'freeTrial' | 'schedule' | 'demo'> & {
  source: string; alt: string; score: string; ratingValue: number; reviewCount: number;
};

const prices = [
  ['', '0', 'Бесплатно'], ['', '1500', 'До 1 500 ₽'], ['1500', '2000', '1 500–2 000 ₽'],
  ['2000', '2500', '2 000–2 500 ₽'], ['2500', '3000', '2 500–3 000 ₽'], ['3000', '', 'От 3 000 ₽'],
];

function CatalogCard({ row, category, options }: { row: CatalogRow; category?: Category; options: string }) {
  const query = new URLSearchParams(options);
  query.set('from', 'catalog');
  return <article className="org-card" id={`org-${row.slug}`}>
    <div className="org-photo"><span className="org-category">{category?.name}</span>
      <Picture source={row.source} alt={row.alt} sizes="(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 33vw" />
    </div>
    <div className="org-body">
      <div className="org-title"><h2>{row.name}</h2>
        {row.score && <span className="card-rating" aria-label={`Оценка ${row.score} из 5${row.demo ? ' по демонстрационным отзывам' : ''}`}>{row.score}</span>}
      </div>
      <p className="org-summary">{row.focus}</p>
      <div className="org-tags"><span className="org-age">{ageLabel(row.minAge, row.maxAge)}</span>
        <span className={`org-trial${row.freeTrial ? '' : ' unavailable'}`}>
          {row.freeTrial ? <><Icon name="check" /> Пробное бесплатно</> : 'Нет бесплатного пробного'}
        </span></div>
      <p className="org-location"><Icon name="pin" /><span>{row.district} · {row.address}</span></p>
      <p className="org-time"><Icon name="time" /><span>{row.schedule}</span></p>
      <div className="org-bottom"><div className="org-price">{row.monthlyPriceRub ? <>{row.monthlyPriceRub.toLocaleString('ru-RU')} ₽<span> / мес.</span></> : 'Бесплатно'}</div>
        <a className="more" aria-label={`Подробнее о «${row.name}»`} href={`${pagePath(sectionPath(row.slug))}?${query}`}>Подробнее <Icon name="arrow" /></a>
      </div>
    </div>
  </article>;
}

export function Catalog({ categories, rows, initialCategory = '' }: { categories: Category[]; rows: CatalogRow[]; initialCategory?: string }) {
  const [filters, setFilters] = useState<Filters>({ category: initialCategory });
  const [expanded, setExpanded] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const listing = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef('');
  const { age = '', category = '', q = '', min = '', max = '', trial = '', sort = '' } = filters;
  const wrongOrder = min !== '' && max !== '' && Number(min) > Number(max);
  const error = invalid ? 'Укажите целую сумму от 0 ₽.' : wrongOrder ? 'Цена «До» должна быть не меньше цены «От».' : '';
  const visible = error ? [] : getResults(filters, rows, categories);
  const selected = categories.find((item) => item.slug === category);
  const filterCount = [age, category, min || max, trial].filter(Boolean).length;

  useEffect(() => {
    const mobile = matchMedia('(max-width: 859px)');
    const restore = () => {
      const params = new URLSearchParams(location.hash ? location.hash.slice(1) : location.search);
      pendingFocus.current = params.get('focus') || '';
      setInvalid(false);
      setFilters(parseFilters(params, categories, initialCategory));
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
  }, [categories, initialCategory]);

  useEffect(() => {
    const slug = pendingFocus.current;
    if (!slug) return;
    const card = document.getElementById('org-' + slug);
    if (!card) return;
    pendingFocus.current = '';
    card.scrollIntoView({ block: 'center', behavior: 'instant' });
    card.querySelector('a')?.focus({ preventScroll: true });
  }, [filters]);

  function update(next: Filters, invalidPrice = false) {
    setInvalid(invalidPrice);
    setFilters(next);
    if (invalidPrice || (next.min && next.max && Number(next.min) > Number(next.max))) return;
    const params = filterParams(next);
    if (initialCategory && !next.category) params.set('category', '');
    history.replaceState(history.state, '', location.pathname + (params.size ? `#${params}` : ''));
    if (!matchMedia('(max-width: 859px)').matches && (listing.current?.getBoundingClientRect().top ?? 0) < 0) {
      title.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }

  function showResults(event?: FormEvent) {
    event?.preventDefault();
    if (event && error) return;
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
      <span id="total" role="status">{error ? 'Проверьте цену' : countLabel(visible.length, ['организация', 'организации', 'организаций'])}</span></div>
    <div className="catalog-body">
      <div className="catalog-tools">
        <button className="mobile-btn" id="toggle-filters" type="button" ref={toggle} aria-expanded={expanded} aria-controls="filters" onClick={() => setExpanded(!expanded)}>
          <Icon name="filters" /><span id="toggle-label">Фильтры{filterCount ? ` · ${filterCount}` : ''}</span>
        </button>
        <label className="sort-control"><Icon name="sort" /><select id="sort" aria-label="Сортировать организации" value={sort} onChange={(event) => update({ ...filters, sort: event.target.value }, invalid)}>
          <option value="">По умолчанию</option><option value="low">Сначала дешевле</option><option value="high">Сначала дороже</option>
          <option value="popular">По популярности</option><option value="rating">По рейтингу</option>
        </select><ChevronIcon /></label>
      </div>
      <aside id="filters" aria-label="Фильтры каталога" data-expanded={expanded}>
        <form id="refine" autoComplete="off" onSubmit={showResults}>
          <div className="filter-head"><h2><Icon name="filters" /> Фильтры</h2>
            <button id="reset-filters" type="button" disabled={!filterCount && !sort && !q && !error} onClick={reset}>Сбросить</button></div>
          <label className="filter-group"><span>Возраст ребёнка</span><span className="category-select">
            <select name="age" id="age" value={age} onChange={(event) => update({ ...filters, age: event.target.value }, invalid)}>
              <option value="">Любой возраст</option>{ageOptions.map((value) => <option key={value} value={value}>{ageLabel(value)}</option>)}
            </select><ChevronIcon /></span></label>
          <label className="filter-group"><span>Категория</span><span className="category-select">
            <select name="category" id="category" value={category} onChange={(event) => update({ ...filters, category: event.target.value }, invalid)}>
              <option value="">Все категории</option>{categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
            </select><ChevronIcon /></span></label>
          <fieldset><legend>Цена в месяц, ₽</legend><div className="price-pair">
            {(['min', 'max'] as const).map((key, index) => <label key={key}>{index ? 'До' : 'От'}
              <input name={key} type="number" min="0" step="1" inputMode="numeric" aria-label={`Цена ${index ? 'до' : 'от'}, рублей в месяц`}
                placeholder={index ? '∞' : '0'} value={filters[key] || ''} onChange={(event) => {
                  const form = event.currentTarget.form;
                  const entries = Array.from(form?.querySelectorAll<HTMLInputElement>('.price-pair input') || []);
                  update({ ...filters, [key]: event.currentTarget.value }, entries.some((input) => !input.validity.valid));
                }} />
            </label>)}
          </div>
          {error && <small id="price-error" role="alert">{error}</small>}
          <div className="price-presets" role="group" aria-label="Диапазоны цены в месяц, ₽">
            {prices.map(([from, to, label]) => <label className="price-option" key={label}>
              <input type="radio" name="price-range" checked={!error && min === from && max === to}
                onChange={() => update({ ...filters, min: from, max: to })} /><span>{label}</span></label>)}
          </div></fieldset>
          <fieldset><legend>Бесплатное пробное занятие</legend><div className="filter-choices">
            {[['yes', 'Да'], ['no', 'Нет']].map(([value, label]) => <button type="button" className="price-option trial-option" key={value}
              aria-pressed={trial === value} onClick={() => update({ ...filters, trial: trial === value ? '' : value }, invalid)}>
              {label}
            </button>)}
          </div></fieldset>
          <button className="btn mobile-btn" id="apply" type="submit" disabled={!!error}>Показать результаты ({visible.length})</button>
        </form>
      </aside>
      <section className="results" aria-label="Организации">
        {q && <button id="remove-term" type="button" aria-label={`Удалить запрос «${q}»`} onClick={() => update({ ...filters, q: '' }, invalid)}>Поиск «{q}» ×</button>}
        <div id="listing" ref={listing}>{visible.map((row) => <CatalogCard key={row.slug} row={row}
          category={categories.find((item) => item.slug === row.category)} options={filterParams(filters).toString()} />)}</div>
        {!visible.length && <div id="empty-results"><Icon name="search" /><h2>{error ? 'Проверьте цену' : 'Занятий по этим условиям нет'}</h2>
          <p>{error || 'Попробуйте другой возраст, категорию или цену.'}</p><button id="clear-results" className="btn" type="button" onClick={reset}>Сбросить фильтры</button>
        </div>}
      </section>
    </div>
  </main>;
}

function ChevronIcon() {
  return <svg className="line-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>;
}

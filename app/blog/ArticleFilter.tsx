'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

type Category = { slug: string; name: string };
type Item = { slug: string; topic?: string; minAge?: number; maxAge?: number; link: ReactNode };
const blank = { topic: '', age: '' };
const ageValues = ['2', '3', '4', '5', '6', '7', '8', '9', '10'];
const format = new Intl.PluralRules('ru');

export function ArticleFilter({ items, categories, extras, topicPage = false }: {
  items: Item[]; categories?: Category[]; extras?: ReactNode; topicPage?: boolean;
}) {
  const [filter, setFilter] = useState(blank);
  const field = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    const restore = () => {
      const params = new URLSearchParams(location.hash.slice(1));
      const topic = categories?.find((category) => category.slug === params.get('topic'))?.slug || '';
      const age = params.get('age') || '';
      setFilter({ topic, age: ageValues.includes(age) ? age : '' });
    };
    restore();
    window.addEventListener('hashchange', restore);
    window.addEventListener('pageshow', restore);
    return () => {
      window.removeEventListener('hashchange', restore);
      window.removeEventListener('pageshow', restore);
    };
  }, [categories]);

  function update(next: typeof blank) {
    const params = new URLSearchParams();
    if (next.topic) params.set('topic', next.topic);
    if (next.age) params.set('age', next.age);
    history.replaceState(history.state, '', location.pathname + location.search + (params.size ? `#${params}` : ''));
    setFilter(next);
  }

  function reset() {
    update(blank);
    field.current?.focus();
  }

  const active = !!(filter.topic || filter.age);
  const visible = items.filter(({ topic, minAge, maxAge }) => (!filter.topic || topic === filter.topic) &&
    (!filter.age || (minAge != null && maxAge != null && minAge <= Number(filter.age) && Number(filter.age) <= maxAge)));
  const keys = new Set(visible.map((item) => item.slug));
  const plural = format.select(visible.length);
  const form = <form className="blog-filters" aria-label="Фильтры статей" onSubmit={(event) => event.preventDefault()}>
    {categories && <label>Тема<select ref={field} name="topic" value={filter.topic} onChange={(event) => update({ ...filter, topic: event.target.value })}>
      <option value="">Все темы</option>{categories.map((category) => <option key={category.slug} value={category.slug}>{category.name}</option>)}
    </select></label>}
    <label>Возраст ребёнка<select ref={categories ? undefined : field} name="age" value={filter.age}
      onChange={(event) => update({ ...filter, age: event.target.value })}>
      <option value="">Любой возраст</option>{ageValues.map((age) => <option key={age} value={age}>{age} {Number(age) < 5 ? 'года' : 'лет'}</option>)}
    </select></label>
    <button type="button" className="blog-reset" disabled={!active} onClick={reset}>Сбросить</button>
  </form>;

  return <>
    {!topicPage && form}
    {extras && <div hidden={active}>{extras}</div>}
    <section className="blog-section" id={topicPage ? 'topic-articles' : undefined} aria-labelledby="articles-title">
      <div className="blog-section-head"><h2 id="articles-title">{topicPage ? 'Подборки по теме' : active ? 'Результаты' : 'Все статьи'}</h2>
        <p role="status">{visible.length} {plural === 'one' ? 'статья' : plural === 'few' ? 'статьи' : 'статей'}</p></div>
      {topicPage && form}
      <div className="blog-grid">{items.map((item) => <article className="blog-card" key={item.slug} hidden={!keys.has(item.slug)}>{item.link}</article>)}</div>
      {!visible.length && <div className="blog-empty"><p>Для этих условий пока нет статей.</p>
        {active && <button type="button" className="blog-reset" onClick={reset}>Сбросить фильтры</button>}
      </div>}
    </section>
  </>;
}

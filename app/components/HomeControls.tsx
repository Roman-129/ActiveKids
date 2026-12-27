'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ageLabel, ageOptions, categoryPath, countLabel, lookupInterest } from '../../lib/catalog-format';
import { attachCarousel } from '../../lib/carousel';
import { pagePath } from '../../lib/site-paths';
import { Chevron, Icon } from './Icons';
import { HomeHero } from './HomeHero';

type Tile = { slug: string; label: string; icon: ReactNode; counts: number[] };

export function HomeSearch({ tiles }: { tiles: Tile[] }) {
  const [age, setAge] = useState('');
  const ageField = useRef<HTMLSelectElement>(null);
  const ageHash = age ? `#age=${age}` : '';

  useEffect(() => {
    const restore = () => setAge(ageField.current?.value || '');
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, []);

  return <>
    <HomeHero>
      <form className="search" id="search" tabIndex={-1} role="search" action={pagePath('/catalog')} onSubmit={(event) => {
        event.preventDefault();
        const term = String(new FormData(event.currentTarget).get('q') || '').trim();
        const { category, subcategory } = lookupInterest(term);
        const params = new URLSearchParams();
        if (age) params.set('age', age);
        if (subcategory) params.set('subcategory', subcategory);
        if (term && !category) params.set('q', term);
        location.assign(pagePath(category ? categoryPath(category) : '/catalog') + (params.size ? `#${params}` : ''));
      }}>
        <label className="field"><span>Возраст ребёнка</span>
          <select id="age" name="age" ref={ageField} defaultValue="" onChange={(event) => setAge(event.target.value)}>
            <option value="">Любой возраст</option>{ageOptions.map((value) => <option key={value} value={value}>{ageLabel(value)}</option>)}
          </select><Chevron />
        </label>
        <label className="field"><span>Секция или занятие</span><input id="q" name="q" type="search" placeholder="Например, танцы" maxLength={120} /></label>
        <button type="submit" className="btn">Найти</button>
      </form>
    </HomeHero>
    <section className="section category-section">
      <div className="row category-heading"><h2>Что интересно ребёнку?</h2>
        <a className="all-categories" id="all-categories" href={pagePath('/catalog') + ageHash}>Смотреть все категории <Icon name="arrow" className="icon" /></a>
      </div>
      <div className="cats">{tiles.map((tile) => {
        const count = tile.counts[age ? Number(age) - 1 : 0];
        return <a key={tile.slug} className="cat" href={pagePath(categoryPath(tile.slug)) + ageHash}>
          {tile.icon}<Icon name="diagonal" className="cat-arrow" /><h3>{tile.label}</h3>
          <span className="count">{count ? countLabel(count, ['занятие', 'занятия', 'занятий']) : 'Нет групп'}</span>
        </a>;
      })}</div>
    </section>
  </>;
}

export function HomeCarousel({ children, legacyPaths }: { children: ReactNode; legacyPaths: Record<string, string> }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const openLegacyGuide = () => {
      const hash = location.hash.slice(1);
      const path = legacyPaths[new URLSearchParams(hash).get('guide') || hash];
      if (typeof path === 'string') location.replace(pagePath(path));
    };
    openLegacyGuide();
    window.addEventListener('hashchange', openLegacyGuide);
    const detach = root.current ? attachCarousel(root.current) : undefined;
    return () => {
      detach?.();
      window.removeEventListener('hashchange', openLegacyGuide);
    };
  }, [legacyPaths]);
  return <div ref={root}>
    <span id="range" className="sr-only" aria-live="polite" />
    <div className="carousel">
      <div className="controls" id="controls">
        <button type="button" id="prev" className="prev" aria-label="Предыдущая подборка" aria-controls="track" disabled><Icon name="arrow" className="icon" /></button>
        <button type="button" id="next" aria-label="Следующая подборка" aria-controls="track"><Icon name="arrow" className="icon" /></button>
      </div>
      <div className="track" id="track">{children}</div>
    </div>
  </div>;
}

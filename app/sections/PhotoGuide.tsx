'use client';

import { useEffect, useRef, useState } from 'react';
import center from '../../lib/multiskill.json';
import { catalogCategories, sectionPath } from '../../lib/catalog-format';
import { pagePath } from '../../lib/site-paths';
import { addressLabel, locality, mapAddress } from '../../lib/catalog-address';
import { Picture } from '../components/Picture';
import { CatalogCover } from '../components/CatalogCover';
import type { Cover } from '../../lib/catalog-covers';
import { Icon } from '../components/Icons';
import { ReturnLink } from './ReturnLink';
import './photo-guide.css';

type Lesson = {
  slug: string;
  category: string;
  address: string;
  activity: string;
  age: string;
  website: string;
  phone?: string;
};

type Profile = {
  id: string;
  name: string;
  description?: string;
  directions: string[];
  lessons: Lesson[];
  cover?: Cover;
};

const photos = [
  { file: 'climbing', caption: 'Скалодром', branch: 'V' },
  { file: 'hall', caption: 'Холл', branch: 'V' },
  { file: 'voskresensky', caption: 'Вход', branch: 'V' },
  { file: 'mashinostroiteley', caption: 'Вход', branch: 'M' },
  { file: 'hip-hop', caption: 'Кеды на паркете · Mitchel Lensink', branch: '' },
];
const branchFor = (id: string) => center.branches.find(b => b.id === id)!;
const photoSource = (file: string) => 'photos/multiskill-' + file + '.jpg';
function Gallery() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const slides = photos.filter(photo => photo.branch && branchFor(photo.branch).photo);
  const label = (p: typeof photos[number]) => p.caption + (p.branch ? ' · ' + branchFor(p.branch).address : '');
  const move = (delta: number) => setIndex(i => (i + delta + slides.length) % slides.length);
  return <>
    <div className="pg-photos">
      {slides.slice(0, 3).map((photo, i) => <button key={photo.file} type="button"
        onClick={() => { setIndex(i); dialog.current?.showModal(); }} aria-label={'Открыть фото · ' + label(photo)}>
        <Picture source={photoSource(photo.file)} alt={label(photo)} sizes="(max-width: 760px) 100vw, 55vw" priority={i === 0} />
        {i === 2 && slides.length > 1 && <span><Icon name="gallery" />{slides.length} фото</span>}
      </button>)}
    </div>
    <dialog ref={dialog} aria-label="Фотографии" onKeyDown={e => {
      if (e.key === 'ArrowLeft') move(-1);
      if (e.key === 'ArrowRight') move(1);
    }} onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}>
      <div className="pg-view">
        <button className="pg-close" onClick={() => dialog.current?.close()} aria-label="Закрыть">×</button>
        <Picture source={photoSource(slides[index].file)} alt={label(slides[index])} sizes="750px" />
        <p aria-live="polite">{label(slides[index])}</p>
        {slides.length > 1 && <div className="pg-controls">
          <button onClick={() => move(-1)} aria-label="Предыдущее фото"><Icon name="back" /></button>
          {index + 1} / {slides.length}
          <button onClick={() => move(1)} aria-label="Следующее фото"><Icon name="arrow" /></button>
        </div>}
      </div>
    </dialog>
  </>;
}

function Favorite({ id }: { id: string }) {
  const [saved, setSaved] = useState(false);
  const key = 'aktivkids:favorite:' + id;
  useEffect(() => {
    const restore = () => { try { setSaved(localStorage.getItem(key) === '1'); } catch {} };
    restore();
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, [key]);
  return <button className="pg-heart" aria-label={saved ? 'Убрать из избранного' : 'В избранное'}
    aria-pressed={saved} onClick={() => {
      try { localStorage.setItem(key, saved ? '0' : '1'); } catch {}
      setSaved(!saved);
    }}><Icon name="heart" /></button>;
}

const multiskill: Profile = {
  id: 'multiskill',
  name: center.name,
  description: center.description,
  directions: ['tantsy', 'sport', 'risovanie', 'rannee-razvitie'],
  lessons: center.lessons.map(item => ({
    ...item,
    address: branchFor(item.branch).address,
    phone: branchFor(item.branch).phone,
    website: center.website,
  })),
};

function Contact({ lessons, name }: { lessons: Lesson[]; name: string }) {
  const [open, setOpen] = useState(false);
  const phones = new Map(lessons.filter(item => item.phone).map(item => [item.address, item.phone!]));
  const sites = [...new Set(lessons.map(item => item.website).filter(Boolean))];
  if (!phones.size && !sites.length) return <p className="pg-no-contacts">Контакты уточняются</p>;
  return <>
    <button className="pg-action" aria-expanded={open} onClick={() => setOpen(!open)}>
      {name === center.name ? 'Связаться с центром' : 'Контакты'}
    </button>
    {open && <div className="pg-contacts">
      {[...phones].map(([address, phone]) => <div key={address}>
        <span>{address}</span>
        <a href={'tel:' + phone.replace(/[ ()-]/g, '')}>{phone}</a>
      </div>)}
      {sites.map(url => <a key={url} href={url} target="_blank" rel="noreferrer">
        {url === center.website ? 'Multiskill во ВКонтакте' :
          sites.length === 1 ? 'Страница организации' : lessons.find(item => item.website === url)?.activity}
        <Icon name="diagonal" />
      </a>)}
    </div>}
  </>;
}

export function PhotoGuide({ profile = multiskill }: { profile?: Profile }) {
  const { id, name, cover, lessons, directions } = profile;
  const [query, setQuery] = useState('');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const restore = () => setQuery(window.location.search);
    restore();
    setReady(true);
    window.addEventListener('pageshow', restore);
    window.addEventListener('popstate', restore);
    return () => {
      window.removeEventListener('pageshow', restore);
      window.removeEventListener('popstate', restore);
    };
  }, []);

  const params = new URLSearchParams(query);
  const previous = lessons.find(item => item.slug === params.get('lesson'));
  const addresses = [...new Set(lessons.map(item => item.address))];
  const selected = params.get('address') ?? previous?.address;
  const address = selected && addresses.includes(selected) ? selected : '';
  const visible = lessons.filter(item => !address || item.address === address);
  const places = [...new Set(visible.map(item => locality(item.address)))].join(' · ');
  const tabs = directions.filter(id => visible.some(item => item.category === id));
  const preferred = params.get('direction') || previous?.category;
  const direction = preferred && tabs.includes(preferred) ? preferred : tabs[0];
  const activities = visible.filter(item => item.category === direction);
  const names = [...new Set(activities.map(item => item.activity))];

  function change(key: 'address' | 'direction', value: string) {
    params.set(key, value);
    window.history.replaceState(window.history.state, '', '?' + params);
    setQuery(params.toString());
  }

  function link(item: Lesson) {
    const next = new URLSearchParams(query);
    next.delete('lesson');
    next.delete('direction');
    next.delete('address');
    if (item.slug !== previous?.slug) next.delete('group');
    if (!next.has('origin') && previous) next.set('origin', previous.slug);
    return pagePath(sectionPath(item.slug)) + (next.size ? '?' + next : '');
  }

  return <main className="pg">
    <ReturnLink slug={previous?.slug || ''} category={previous?.category || ''} guideLinks={{}} />
    <div className="pg-paper" data-ready={ready}>
      <div className="pg-gallery">
        {cover ? <figure className="pg-cover"><CatalogCover cover={cover} detail priority /></figure> : <Gallery />}
      </div>
      <div className="pg-head">
        <div>
          <h1>{name}</h1>
          {profile.description && <p>{profile.description}</p>}
          <a className="pg-place" href="#branches" onClick={() => {
            const branches = document.querySelector<HTMLDetailsElement>('#branches');
            if (branches) branches.open = true;
          }}><Icon name="pin" />{places}{profile === multiskill && ' · ' + addresses.length + ' филиала'}</a>
        </div>
        <Favorite id={id} />
        <Contact lessons={visible} name={name} />
      </div>
      {addresses.length > 1 && <label className="pg-address">
        <span>Адрес</span>
        <select value={address} onChange={e => change('address', e.target.value)}>
          <option value="">Все адреса</option>
          {addresses.map(item => <option key={item} value={item}>{addressLabel(item)}</option>)}
        </select>
      </label>}
      {tabs.length > 1 && <nav className="pg-tabs" aria-label="Направления">
        {tabs.map(id => {
          const title = catalogCategories.find(category => category.slug === id)?.name;
          return <button key={id} aria-pressed={id === direction} onClick={() => change('direction', id)}>
            <span className="pg-full">{title}</span>
            <span className="pg-short">{id === 'risovanie' ? 'Творчество' : id === 'rannee-razvitie' ? 'Развитие' : title}</span>
          </button>;
        })}
      </nav>}
      {names.map(title => <div className="pg-course" key={title}>
        {profile === multiskill && direction === 'tantsy' &&
          <Picture source={photoSource('hip-hop')} alt="Кеды на паркете · фото направления" sizes="320px" />}
        <div><h2>{title}</h2>
          {activities.filter(item => item.activity === title).map(item =>
            <a key={item.slug} className="pg-row" href={link(item)} aria-current={item.slug === previous?.slug ? 'true' : undefined}>
              <span>{addressLabel(item.address)}</span>
              <small>{item.age || 'Возраст уточняйте'}</small><Icon name="next" />
            </a>)}
        </div>
      </div>)}
      <details className="pg-section" id="branches">
        <summary>{profile === multiskill ? 'Филиалы' : 'Адреса'}</summary>
        {addresses.map(item => <p key={item}><a href={'https://yandex.ru/maps/?text=' + encodeURIComponent(mapAddress(item))}
          target="_blank" rel="noreferrer">{addressLabel(item)} <Icon name="diagonal" /></a></p>)}
      </details>
      <details className="pg-section"><summary>Отзывы</summary><p>Пока нет отзывов</p></details>
    </div>
  </main>;
}

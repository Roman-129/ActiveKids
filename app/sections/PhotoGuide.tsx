'use client';

import { useEffect, useRef, useState } from 'react';
import center from '../../lib/multiskill.json';
import { catalogCategories, sectionPath } from '../../lib/catalog-format';
import { pagePath } from '../../lib/site-paths';
import { Picture } from '../components/Picture';
import { Icon } from '../components/Icons';
import { ReturnLink } from './ReturnLink';
import './photo-guide.css';

type Lesson = typeof center.lessons[number];
type Group = typeof center.groups[number];
const profile = '/organizations/multiskill';
const directions = ['tantsy', 'sport', 'risovanie', 'rannee-razvitie'];
const photos = [
  { file: 'climbing', caption: 'Скалодром', branch: 'V' },
  { file: 'hall', caption: 'Холл', branch: 'V' },
  { file: 'voskresensky', caption: 'Вход', branch: 'V' },
  { file: 'mashinostroiteley', caption: 'Вход', branch: 'M' },
  { file: 'hip-hop', caption: 'Кеды на паркете · Mitchel Lensink', branch: '' },
];
const branchFor = (id: string) => center.branches.find(b => b.id === id)!;
const photoSource = (file: string) => 'photos/multiskill-' + file + '.jpg';
const ageLabel = (g: Group) => g.max ? g.min + '–' + g.max + ' лет' : 'От ' + g.min + ' лет';
const fits = (g: Group, age: number) => age >= g.min && (g.max === null || age <= g.max);

function Gallery({ lesson }: { lesson?: Lesson }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const slides = photos.filter(photo => {
    if (!photo.branch) return lesson?.category === 'tantsy';
    return branchFor(photo.branch).photo && (!lesson || photo.branch === lesson.branch);
  });
  if (lesson) slides.sort((a, b) => Number(!!a.branch) - Number(!!b.branch));
  if (!slides.length) return null;
  const label = (p: typeof photos[number]) => p.caption + (p.branch ? ' · ' + branchFor(p.branch).address : '');
  const move = (delta: number) => setIndex(i => (i + delta + slides.length) % slides.length);
  return <>
    <div className={'pg-photos' + (lesson ? ' pg-single' : '')}>
      {slides.slice(0, lesson ? 1 : 3).map((photo, i) => <button key={photo.file} type="button"
        onClick={() => { setIndex(i); dialog.current?.showModal(); }} aria-label={'Открыть фото · ' + label(photo)}>
        <Picture source={photoSource(photo.file)} alt={label(photo)} sizes="(max-width: 760px) 100vw, 55vw" priority={i === 0} />
        {i === (lesson ? 0 : 2) && slides.length > 1 && <span><Icon name="gallery" />{slides.length} фото</span>}
      </button>)}
    </div>
    {lesson && <p className="pg-caption">{label(slides[0])}</p>}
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

function Contact({ lesson }: { lesson?: Lesson }) {
  const [open, setOpen] = useState(false);
  const branches = lesson ? [branchFor(lesson.branch)] : center.branches;
  return <>
    <button className="pg-action" aria-expanded={open} onClick={() => setOpen(!open)}>Связаться с центром</button>
    {open && <div className="pg-contacts">
      {branches.filter(b => b.phone).map(b => <div key={b.id}>
        <span>{b.address}</span>
        <a href={'tel:' + b.phone.replace(/[ ()-]/g,'')}>{b.phone}</a>
      </div>)}
      <a href={center.website} target="_blank" rel="noreferrer">Multiskill во ВКонтакте <Icon name="diagonal" /></a>
    </div>}
  </>;
}

function Conditions({ lesson, age, groupId, onSelect }: {
  lesson: Lesson; age: number; groupId: string; onSelect: (id: string) => void;
}) {
  const [compare, setCompare] = useState(false);
  const groups = center.groups.filter(g => g.slug === lesson.slug && !g.general);
  const selected = groups.find(g => g.id === groupId) || groups.find(g => fits(g, age)) || groups[0];
  const fields = (g?: Group) => {
    const price = g?.price ? (g.price === '0' ? 'Бесплатно' : g.price + ' ₽ · ' + g.period) : 'Уточняйте';
    const teacher = g?.teacher || lesson.teacher;
    return <dl>
      <div><dt>Стоимость</dt><dd>{price}</dd></div>
      <div><dt>Расписание</dt><dd>{g?.schedule || 'Уточняйте'}</dd></div>
      {g?.minutes && <div><dt>Длительность</dt><dd>{g.minutes} мин</dd></div>}
      <div><dt>Пробное занятие</dt><dd>{g?.trial || 'Уточняйте'}</dd></div>
      {teacher && <div><dt>Преподаватель</dt><dd>{teacher}</dd></div>}
    </dl>;
  };
  return <div className="pg-conditions">
    {groups.length > 1 && <div className="pg-groups" aria-label="Возрастные группы">
      {groups.map(g => <button key={g.id} aria-pressed={g === selected} onClick={() => {
        onSelect(g.id); setCompare(false);
      }}>{ageLabel(g)}</button>)}
    </div>}
    <div aria-live="polite">
      {age > 0 && groups.length > 0 && !groups.some(g => fits(g, age)) && <p>Для этого возраста уточните группу у центра.</p>}
      {compare ? <div className="pg-compare">{groups.map(g => <div key={g.id}>
        <strong>{ageLabel(g)}</strong>{fields(g)}
      </div>)}</div> : fields(selected)}
      {selected?.priceNote && !selected.price && <p className="pg-caption">{selected.priceNote}</p>}
    </div>
    {groups.length > 1 && <button className="pg-link" aria-expanded={compare} onClick={() => setCompare(!compare)}>
      {compare ? 'К выбранной группе' : 'Сравнить все группы'}
    </button>}
  </div>;
}

export function PhotoGuide({ slug }: { slug?: string }) {
  const lesson = center.lessons.find(item => item.slug === slug);
  const [query, setQuery] = useState('');
  const [direction, setDirection] = useState('tantsy');
  const [groupId, setGroupId] = useState('');
  const [ready, setReady] = useState(false);
  const params = new URLSearchParams(query);
  const origin = center.lessons.find(item => item.slug === params.get('origin')) || lesson;
  const previous = center.lessons.find(item => item.slug === params.get('lesson'));
  const branch = lesson && branchFor(lesson.branch);
  const nearby = center.lessons.filter(item => item.activity === lesson?.activity);
  useEffect(() => {
    const restore = () => {
      const values = new URLSearchParams(window.location.search);
      setQuery(values.toString());
      setDirection(center.lessons.find(item => item.slug === values.get('lesson'))?.category || 'tantsy');
      setGroupId(values.get('group') || '');
    };
    restore();
    setReady(true);
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, []);
  function link(item?: Lesson) {
    const next = new URLSearchParams(query);
    if (origin) next.set('origin', origin.slug);
    if (item) {
      next.delete('lesson');
      if (item.slug !== previous?.slug) next.delete('group');
    } else if (lesson) {
      next.set('lesson', lesson.slug);
      if (groupId) next.set('group', groupId);
    }
    return pagePath(item ? sectionPath(item.slug) : profile) + (next.size ? '?' + next : '');
  }
  function selectGroup(id: string) {
    params.set('group', id);
    window.history.replaceState(window.history.state, '', '?' + params);
    setQuery(params.toString());
    setGroupId(id);
  }
  function row(item: Lesson) {
    return <a key={item.slug} className="pg-row" href={link(item)} aria-current={item.slug === previous?.slug ? 'true' : undefined}>
      <span>{branchFor(item.branch).address}</span><small>{item.age || 'Возраст уточняйте'}</small><Icon name="next" />
    </a>;
  }
  const activities = center.lessons.filter(item => item.category === direction);
  const names = [...new Set(activities.map(item => item.activity))];
  return <main className="pg">
    <ReturnLink slug={origin?.slug || center.lessons[0].slug} category={origin?.category || 'tantsy'} guideLinks={{}} />
    <div className={'pg-paper' + (lesson ? ' pg-lesson' : '')} data-ready={ready}>
      <div className="pg-gallery"><Gallery lesson={lesson} /></div>
      <div className="pg-head">
        <div>
          <h1>{lesson?.activity || center.name}</h1>
          {lesson ? <a className="pg-link" href={link()}>{center.name} <Icon name="next" /></a> : <p>{center.description}</p>}
          {!lesson && <a className="pg-place" href="#branches" onClick={() => {
            const branches = document.querySelector<HTMLDetailsElement>('#branches');
            if (branches) branches.open = true;
          }}><Icon name="pin" />Йошкар-Ола · {center.branches.length} филиала</a>}
        </div>
        <Favorite id={slug || 'multiskill'} />
        {!lesson && <Contact />}
      </div>
      {lesson && branch ? <>
        <div className="pg-summary">
          <div>
            {nearby.length > 1 ? <select aria-label="Адрес занятия" value={lesson.slug} onChange={e => {
              const item = nearby.find(x => x.slug === e.target.value);
              if (item) window.location.assign(link(item));
            }}>{nearby.map(item => <option key={item.slug} value={item.slug}>{branchFor(item.branch).address}</option>)}</select>
              : <strong>{branch.address}</strong>}
            <p>{lesson.age || 'Возраст уточняйте'}</p>
            <Conditions lesson={lesson} age={Number(params.get('age'))} groupId={groupId} onSelect={selectGroup} />
          </div>
          <div className="pg-side">
            <Contact lesson={lesson} />
            <a href={'https://yandex.ru/maps/?text=' + encodeURIComponent(branch.city + ', ' + branch.address)}
              target="_blank" rel="noreferrer"><Icon name="pin" />На карте <Icon name="diagonal" /></a>
          </div>
        </div>
        <section className="pg-section">
          <h2>О занятии</h2><p>{lesson.description}</p>
          {lesson.program && <><h3>Программа</h3><p>{lesson.program}</p></>}
          <a className="pg-link" href={lesson.source} target="_blank" rel="noreferrer">Источник сведений <Icon name="diagonal" /></a>
          {lesson.date && <p>Проверено {lesson.date}</p>}
        </section>
        {nearby.length > 1 && <section className="pg-section">
          <h2>Это занятие по другим адресам</h2>{nearby.filter(item => item !== lesson).map(row)}
        </section>}
      </> : <>
        <nav className="pg-tabs" aria-label="Направления">
          {directions.map(id => <button key={id} aria-pressed={id === direction} onClick={() => setDirection(id)}>
            <span className="pg-full">{catalogCategories.find(category => category.slug === id)?.name}</span>
            <span className="pg-short">{id === 'risovanie' ? 'Творчество' : id === 'rannee-razvitie' ? 'Развитие' :
              catalogCategories.find(category => category.slug === id)?.name}</span>
          </button>)}
        </nav>
        {names.map(name => <div className="pg-course" key={name}>
          {direction === 'tantsy' && <Picture source={photoSource('hip-hop')} alt="Кеды на паркете · фото направления" sizes="320px" />}
          <div><h2>{name}</h2>{activities.filter(item => item.activity === name)
            .sort((a,b) => center.branches.findIndex(x => x.id === a.branch) - center.branches.findIndex(x => x.id === b.branch))
            .map(row)}</div>
        </div>)}
        <details className="pg-section" id="branches">
          <summary>Филиалы</summary>
          {center.branches.map(b => <p key={b.id}><a href={'https://yandex.ru/maps/?text=' + encodeURIComponent(b.city + ', ' + b.address)}
            target="_blank" rel="noreferrer">{b.address} <Icon name="diagonal" /></a></p>)}
        </details>
      </>}
      <details className="pg-section"><summary>Отзывы</summary><p>Пока нет отзывов</p></details>
    </div>
  </main>;
}

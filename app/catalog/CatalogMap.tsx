import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import type { Map as LibreMap } from 'maplibre-gl';
import { activityAgeText, sectionPath } from '../../lib/catalog-format';
import { organizationHref, organizationId } from '../../lib/organization-links';
import { assetPath, pagePath } from '../../lib/site-paths';
import { polygonError, radii, radiusLabel, type Point, type Zone } from '../../lib/map-geometry';
import type { Venue, View } from './venues';
import { MapCanvas } from './MapCanvas';

type Props = {
  places: Venue[];
  active?: Venue;
  view: View;
  change: (patch: Partial<View>) => void;
  options: string;
  toList: () => void;
  restoreTarget: MutableRefObject<string>;
};

function Details({ active, options, close }: { active: Venue; options: string; close: () => void }) {
  const params = new URLSearchParams(options);
  params.set('from', 'catalog');
  return <section className="venue-panel" id="venue-panel" tabIndex={-1} aria-label={'Занятия · ' + active.address}
    onKeyDown={e => { if (e.key === 'Escape') close(); }}>
    <div className="venue-heading">
      <h2>{active.address}</h2>
      <button type="button" aria-label="Закрыть площадку" onClick={close}>×</button>
    </div>
    {Array.from(active.groups, ([key, rows]) => {
      const row = rows[0];
      const id = organizationId(row);
      return <div className="venue-org" key={key}>
        {id ? <a id={'profile-' + row.slug} href={organizationHref(id, row.slug, params.toString())}>
          {row.name}<span aria-hidden="true">→</span></a> : <b>{row.name}</b>}
        {rows.map(item => <a key={item.slug} className="venue-lesson" id={'lesson-' + item.slug}
          href={pagePath(sectionPath(item.slug)) + '?' + params}>
          {item.activity}<small>{activityAgeText(item)}</small>
        </a>)}
      </div>;
    })}
  </section>;
}

export function CatalogMap({ places, active, view, change, options, toList, restoreTarget }: Props) {
  const map = useRef<LibreMap | null>(null);
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState<'radius' | 'polygon' | null>(null);
  const [points, setPoints] = useState<Point[]>([]);
  const [edit, setEdit] = useState<number | null>(null);
  const [meters, setMeters] = useState(1000);
  const [message, setMessage] = useState('');
  const zone = view.zone;
  const focusPanel = useRef(false);
  const wasZone = useRef(zone);
  useEffect(() => {
    if (wasZone.current && !zone) {
      setMode(null);
      setMessage('');
      setEdit(null);
      setPoints([]);
    }
    wasZone.current = zone;
  }, [zone]);
  useEffect(() => {
    if (!active) return;
    const saved = typeof restoreTarget.current === 'string' ? restoreTarget.current : '';
    const link = saved && document.getElementById(saved);
    const panel = document.getElementById('venue-panel');
    if (link && panel?.contains(link)) {
      link.focus({ preventScroll: true });
      link.scrollIntoView({ block: 'nearest' });
    } else if (!panel?.contains(document.activeElement) && (focusPanel.current || !saved)) {
      panel?.focus({ preventScroll: true });
      if (matchMedia('(max-width: 1099px)').matches) panel?.scrollIntoView({ block: 'nearest' });
    }
    restoreTarget.current = '';
    focusPanel.current = false;
  }, [active]);

  function select(id: string) {
    const place = places.find(p => p.id === id);
    if (place) map.current?.jumpTo({ center: place.point });
    if (id === active?.id) document.getElementById('venue-panel')?.focus();
    focusPanel.current = true;
    change({ selected: id });
  }
  function close() {
    change({ selected: undefined });
    (document.getElementById('pin-' + active?.id) || document.getElementById('show-map'))?.focus({ preventScroll: true });
  }
  function begin(next: typeof mode) {
    setMode(next);
    setMessage('');
    setEdit(null);
    setPoints(next === 'polygon' && zone?.type === 'polygon' ? zone.points : []);
    setMeters(zone?.type === 'radius' ? zone.meters : 1000);
    if (next) change({ selected: undefined });
  }
  function apply(next: Zone) {
    change({ zone: next, selected: undefined });
    begin(null);
  }
  function add(point: Point) {
    if (mode === 'radius') return apply({ type: 'radius', center: point, meters });
    if (!mode) return;
    setMessage('');
    if (edit !== null) {
      setPoints(points.map((p,i) => i === edit ? point : p));
      setEdit(null);
    } else if (points.length >= 500) setMessage('Достигнут предел в 500 вершин.');
    else setPoints([...points, point]);
  }
  function finish() {
    const error = polygonError(points);
    if (error) setMessage(error);
    else apply({ type: 'polygon', points });
  }
  function remove(index: number) {
    setPoints(points.filter((_,i) => i !== index));
    setEdit(null);
    setMessage('');
  }
  const radius = mode === 'radius' ? meters : zone?.type === 'radius' ? zone.meters : 0;
  const error = failed || (!places.length && !zone && !view.camera);
  if (error) return <div className="map-message" role="status">
    <p>{failed ? 'Карта не загрузилась. Выбранные условия сохранены.' : 'Для этих занятий пока нет проверенных точек.'}</p>
    {failed && <button type="button" onClick={() => setFailed(false)}>Повторить</button>}
    <button type="button" onClick={toList}>К списку</button>
  </div>;

  return <div className="catalog-map" onKeyDown={e => { if (e.key === 'Escape' && mode) begin(null); }}>
    <div className="zone-tools">
      <button type="button" aria-pressed={mode === 'radius'} onClick={() => begin('radius')}>
        {zone?.type === 'radius' ? 'Перенести центр' : 'Радиус'}</button>
      <button type="button" aria-pressed={mode === 'polygon'} onClick={() => begin('polygon')}>
        {zone?.type === 'polygon' ? 'Изменить область' : 'Выделить область'}</button>
      {!mode && places.length > 0 && <button type="button" className="fit-map" onClick={() => {
        const xs = places.map(p => p.point[0]), ys = places.map(p => p.point[1]);
        map.current?.fitBounds([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
          { padding: 48, maxZoom: 15, duration: 0 });
      }}>Все точки</button>}
      {radius > 0 && mode !== 'polygon' && <div role="group" aria-label="Радиус по прямой">
        {radii.map(m => <button key={m} type="button" aria-pressed={m === radius}
          onClick={() => mode ? setMeters(m) : zone?.type === 'radius' && apply({ ...zone, meters: m })}>{radiusLabel(m)}</button>)}
      </div>}
    </div>
    {mode && <div className="drawing">
      <p role="status">{mode === 'radius' ? 'Укажите центр на карте. Расстояние считается по прямой.' :
        edit !== null ? 'Укажите новое положение вершины ' + (edit+1) + '.' :
        'Нажимайте на карту, чтобы добавить вершины. Для изменения выберите номер. Вершин: ' + points.length}</p>
      {mode === 'polygon' && !!points.length && <div className="point-list" role="group" aria-label="Изменить вершину">
        {points.map((_,i) => <button type="button" aria-pressed={edit === i} key={i}
          onClick={() => setEdit(edit === i ? null : i)}>{i+1}</button>)}
      </div>}
      <div className="zone-tools">
        <button type="button" onClick={() => { if (map.current) add(map.current.getCenter().toArray() as Point); }}>
          По центру карты</button>
        {mode === 'polygon' && <>
          <button type="button" disabled={!points.length} onClick={() => remove(edit ?? points.length - 1)}>
            {edit !== null ? 'Удалить вершину' : 'Шаг назад'}</button>
          <button type="button" className="finish" onClick={finish}>Готово</button>
        </>}
        <button type="button" onClick={() => begin(null)}>Отмена</button>
      </div>
      {message && <p role="alert">{message}</p>}
    </div>}
    {!places.length && <p role="status">{zone ? 'В этой зоне подходящих площадок нет.' : 'Нет проверенных точек по этим условиям.'}</p>}
    <div className="map-stage">
      <MapCanvas places={places} camera={view.camera} selected={active?.id}
        zone={mode ? undefined : zone} draft={mode === 'polygon' ? points : undefined} editing={!!mode}
        instance={map} fail={() => { setFailed(true); begin(null); }} onSelect={select} onPoint={add}
        onCamera={camera => change({ camera })} />
      {active && !mode && <Details key={active.id} active={active} options={options} close={close} />}
    </div>
    <div className="map-credit">Точки зданий · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
      {' · '}<a href={assetPath('/venues-osm.json')} download>Данные ODbL</a>
      {' · '}<a href={assetPath('/map-licenses.txt')}>Лицензии</a></div>
    {!!places.length && !mode && <details className="venue-index">
      <summary>Площадки по адресам ({places.length})</summary>
      {places.map(place => <button key={place.id} type="button" onClick={() => {
        map.current?.jumpTo({ center: place.point, zoom: 16 });
        select(place.id);
        document.querySelector('.map-stage')?.scrollIntoView({ block: 'nearest' });
      }}>{place.address} · {Array.from(place.groups.values(), rows => rows[0].name).join(', ')}</button>)}
    </details>}
  </div>;
}

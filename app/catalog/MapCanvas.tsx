import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import type { Map as LibreMap, GeoJSONSource, StyleSpecification, Marker } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { outline, ring, type Point, type Camera, type Zone } from '../../lib/map-geometry';
import { countLabel } from '../../lib/catalog-format';
import type { Venue } from './venues';

const styleURL = process.env.NEXT_PUBLIC_MAP_STYLE || 'https://tiles.openfreemap.org/styles/liberty';
type Props = {
  places: Venue[];
  selected?: string;
  zone?: Zone;
  camera?: Camera;
  draft?: Point[];
  editing: boolean;
  onCamera: (camera: Camera) => void;
  onSelect: (id: string) => void;
  onPoint: (point: Point) => void;
  instance: MutableRefObject<LibreMap | null>;
  fail: () => void;
};

function localize(style: StyleSpecification) {
  if (!process.env.NEXT_PUBLIC_MAP_STYLE && style.sources.openmaptiles) {
    // Оставляем остановки, но не смешиваем точки каталога с метками магазинов и прочих заведений.
    style.layers = style.layers.filter(layer => !layer.id.startsWith('poi_r'));
    style.layers.push({
      id: 'catalog-house-numbers', source: 'openmaptiles', 'source-layer': 'housenumber',
      type: 'symbol', minzoom: 16,
      layout: { 'text-field': ['get', 'housenumber'], 'text-font': ['Noto Sans Regular'], 'text-size': 12 },
      paint: { 'text-color': '#4c605c', 'text-halo-color': '#fff', 'text-halo-width': 1 },
    });
  }
  for (const layer of style.layers) {
    if (layer.type === 'fill-extrusion' && layer.id === 'building-3d' && layer.paint) {
      layer.paint['fill-extrusion-base'] = ['to-number', ['get', 'render_min_height'], 0];
      layer.paint['fill-extrusion-height'] = ['to-number', ['get', 'render_height'], 0];
    }
    if (layer.type !== 'symbol' || !layer.layout) continue;
    const text = layer.layout['text-field'];
    if (text && JSON.stringify(text).includes('"name:nonlatin"')) {
      layer.layout['text-field'] = ['coalesce', ['get', 'name:ru'], ['get', 'name_ru'], ['get', 'name'], ['get','name:nonlatin'], ['get','name:latin'], ''];
    }
  }
  return style;
}

function shape(zone?: Zone, draft?: Point[]) {
  const points = draft || (zone && outline(zone)) || [];
  const line = draft && points.length < 3;
  const coordinates = draft && points.length > 2 ? ring(points) : points;
  return {
    type: 'FeatureCollection' as const,
    features: [
      ...(points.length < 2 ? [] : [{ type: 'Feature' as const, properties: {},
        geometry: line ? { type: 'LineString' as const, coordinates } : { type: 'Polygon' as const, coordinates: [coordinates] } }]),
      ...(draft || (zone?.type === 'radius' ? [zone.center] : [])).map((coordinates, i) => ({
        type: 'Feature' as const, properties: { index: i + 1 }, geometry: { type: 'Point' as const, coordinates },
      })),
    ],
  };
}

function clusters(map: LibreMap, places: Venue[], selected?: string) {
  const result: { x: number; y: number; members: Venue[] }[] = [];
  const { clientWidth, clientHeight } = map.getContainer();
  const ordered = [...places].sort((a,b) => Number(b.id === selected) - Number(a.id === selected));
  for (const venue of ordered) {
    const { x, y } = map.project(venue.point);
    if (x < -22 || y < -22 || x > clientWidth + 22 || y > clientHeight + 22) continue;
    const close = result.find(group => Math.abs(group.x - x) < 44 && Math.abs(group.y - y) < 44);
    if (close) close.members.push(venue);
    else result.push({ x, y, members: [venue] });
  }
  return result;
}

export function MapCanvas(props: Props) {
  const canvas = useRef<HTMLDivElement>(null);
  const current = useRef(props);
  const [ready, setReady] = useState(false);
  const redraw = useRef<() => void>(() => {});
  useEffect(() => { current.current = props; });
  useEffect(() => {
    const { instance, camera, places } = current.current;
    const abort = new AbortController();
    const markers: Marker[] = [];
    let map: LibreMap | undefined;
    let observer: ResizeObserver | undefined;
    let loaded = false;
    const failed = () => { if (!abort.signal.aborted) current.current.fail(); };
    const timer = window.setTimeout(failed, 25000);
    async function start() {
      const [lib, style] = await Promise.all([
        import('maplibre-gl'),
        fetch(styleURL, { signal: abort.signal }).then(r => {
          if (!r.ok) throw Error('Карта недоступна');
          return r.json() as Promise<StyleSpecification>;
        }),
      ]);
      if (!canvas.current || abort.signal.aborted) return;
      const zone = current.current.zone;
      const center = camera?.center ?? places[0]?.point ?? (zone?.type === 'radius' ? zone.center : zone?.points[0]);
      if (!center) return failed();
      const m = new lib.Map({
        container: canvas.current, style: localize(style), center,
        zoom: camera?.zoom ?? 13, maxZoom: 19, renderWorldCopies: false, dragRotate: false,
        pitchWithRotate: false, attributionControl: false,
        locale: { 'Map.Title': 'Карта площадок', 'NavigationControl.ZoomIn': 'Приблизить',
          'NavigationControl.ZoomOut': 'Отдалить', 'AttributionControl.ToggleAttribution': 'Источники карты' },
      });
      map = instance.current = m;
      m.touchZoomRotate.disableRotation();
      m.addControl(new lib.NavigationControl({ showCompass: false }), 'top-right');
      m.addControl(new lib.AttributionControl({ compact: false }));
      if (!camera && places.length) {
        const bounds = new lib.LngLatBounds();
        places.forEach(p => bounds.extend(p.point));
        m.fitBounds(bounds, { padding: 50, maxZoom: 15, duration: 0 });
      }
      const saveCamera = () => current.current.onCamera({ center: m.getCenter().toArray() as Point, zoom: m.getZoom() });
      const draw = () => {
        if (!loaded) return;
        const { places, selected, editing, zone, draft } = current.current;
        m.getSource<GeoJSONSource>('selection')?.setData(shape(zone, draft));
        const focused = document.activeElement?.id;
        markers.splice(0).forEach(marker => marker.remove());
        m.getCanvas().style.cursor = editing ? 'crosshair' : '';
        if (editing) return;
        for (const { members } of clusters(m, places, selected)) {
          const first = members[0];
          const element = document.createElement('button');
          element.type = 'button';
          element.className = 'venue-marker';
          element.id = 'pin-' + first.id;
          const multi = members.length > 1;
          const selectedHere = first.id === selected;
          element.dataset.kind = selectedHere ? 'selected' : multi ? 'cluster' : 'single';
          element.textContent = multi && m.getZoom() < m.getMaxZoom() ? String(members.length) : '';
          const names = Array.from(first.groups.values(), g => g[0].name).join(', ');
          const label = multi && m.getZoom() < m.getMaxZoom() ? 'Приблизить: ' + countLabel(members.length, ['площадка','площадки','площадок'])
            : first.address + ' · ' + names;
          element.setAttribute('aria-label', label);
          element.title = label;
          element.addEventListener('click', e => {
            e.stopPropagation();
            if (multi && m.getZoom() < m.getMaxZoom()) {
              m.jumpTo({ center: first.point, zoom: Math.min(19, m.getZoom() + 2) });
              document.getElementById(element.id)?.focus({ preventScroll: true });
            } else current.current.onSelect(first.id);
          });
          markers.push(new lib.Marker({ element }).setLngLat(first.point).addTo(m));
          if (focused === element.id) element.focus({ preventScroll: true });
        }
      };
      redraw.current = draw;
      m.on('click', e => {
        if (current.current.editing) current.current.onPoint(e.lngLat.wrap().toArray() as Point);
      });
      m.on('moveend', () => { if (loaded) { saveCamera(); draw(); } });
      m.on('error', e => {
        if (!loaded || !('tile' in e) || !m.queryRenderedFeatures().some(f => f.source !== 'selection')) failed();
      });
      m.getCanvas().addEventListener('webglcontextlost', failed, { signal: abort.signal });
      m.once('load', () => {
        if (abort.signal.aborted) return;
        clearTimeout(timer);
        m.addSource('selection', { type: 'geojson', data: shape() });
        m.addLayer({ id: 'area', type: 'fill', source: 'selection', filter: ['==','$type','Polygon'],
          paint: { 'fill-color': '#16564e', 'fill-opacity': 0.14 } });
        m.addLayer({ id: 'outline', type: 'line', source: 'selection', filter: ['!=','$type','Point'],
          paint: { 'line-color': '#16564e', 'line-width': 3 } });
        m.addLayer({ id: 'vertices', type: 'circle', source: 'selection', filter: ['==','$type','Point'],
          paint: { 'circle-radius': 7, 'circle-color': '#fa755c', 'circle-stroke-width': 2, 'circle-stroke-color': '#182e2b' } });
        loaded = true;
        saveCamera();
        draw();
        setReady(true);
      });
      observer = new ResizeObserver(() => m.resize());
      observer.observe(canvas.current);
    }
    start().catch(failed);
    return () => {
      abort.abort();
      loaded = false;
      observer?.disconnect();
      clearTimeout(timer);
      markers.forEach(marker => marker.remove());
      map?.remove();
      instance.current = null;
    };
  }, []);
  useEffect(() => { redraw.current(); }, [props.places, props.selected, props.editing, props.zone, props.draft]);
  return <div className="map-frame">
    <div className="map-canvas" ref={canvas} />
    {!ready && <p className="map-loading" role="status">Загружаем карту…</p>}
    {ready && props.editing && <span aria-hidden="true" className="map-cross">+</span>}
  </div>;
}

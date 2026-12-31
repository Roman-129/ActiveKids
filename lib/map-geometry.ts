import { Geodesic } from 'geographiclib-geodesic';
import { booleanPointInPolygon } from '@turf/boolean-point-in-polygon';
import { kinks } from '@turf/kinks';

// GeoJSON и MapLibre используют [долгота, широта]. Расстояния в метрах.
export type Point = [number, number];
export const radii = [500, 1000, 2000, 5000];
export type Zone = { type: 'radius'; center: Point; meters: number } | { type: 'polygon'; points: Point[] };
export type Camera = { center: Point; zoom: number };

export function isPoint(p: unknown): p is Point {
  return Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 85;
}
export function ring(points: Point[]) {
  return [...points, points[0]];
}
export function polygonError(points: Point[]) {
  if (points.length < 3) return 'Добавьте не менее трёх вершин.';
  if (new Set(points.map(String)).size !== points.length) return 'Вершины не должны совпадать.';
  const path = ring(points);
  if (kinks({ type: 'LineString', coordinates: path }).features.length) return 'Стороны не должны пересекаться.';
  const [x, y] = points[0];
  const area = points.reduce((sum, [a, b], i) =>
    sum + (a - x) * (path[i+1][1] - y) - (b - y) * (path[i+1][0] - x), 0);
  if (Math.abs(area) < 1e-14) return 'Вершины не должны лежать на одной прямой.';
  return '';
}
export function validZone(zone?: Zone) {
  if (!zone) return true;
  if (zone.type === 'radius') return isPoint(zone.center) && radii.includes(zone.meters);
  return zone.type === 'polygon' && Array.isArray(zone.points) && zone.points.length <= 500 &&
    zone.points.every(isPoint) && !polygonError(zone.points);
}
export function inside(point: Point, zone: Zone) {
  if (zone.type === 'radius') {
    const [lon, lat] = zone.center;
    const distance = Geodesic.WGS84.Inverse(lat, lon, point[1], point[0]).s12!;
    return distance <= zone.meters + 1e-6;
  }
  return booleanPointInPolygon(point, { type: 'Polygon', coordinates: [ring(zone.points)] }, { ignoreBoundary: false });
}
export function outline(zone: Zone) {
  if (zone.type === 'polygon') return ring(zone.points);
  const [lon, lat] = zone.center;
  return ring(Array.from({ length: 180 }, (_, i): Point => {
    const p = Geodesic.WGS84.Direct(lat, lon, i * 2, zone.meters);
    return [p.lon2!, p.lat2!];
  }));
}
export const radiusLabel = (m: number) => m < 1000 ? m + ' м' : m / 1000 + ' км';

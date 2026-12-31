import type { ActivityRow } from '../../lib/catalog-format';
import type { Camera, Point, Zone } from '../../lib/map-geometry';
import { isPoint, validZone } from '../../lib/map-geometry';
import { organizationId } from '../../lib/organization-links';

export type Venue = { id: string; point: Point; address: string; groups: Map<string, ActivityRow[]> };

export function byVenue(rows: ActivityRow[]) {
  const venues = new Map<string, Venue>();
  const organizations = new Set<string>();
  let mapped = 0;
  for (const row of rows) {
    if (!row.venue) continue;
    const { id, point } = row.venue;
    const venue = venues.get(id) ?? { id, point, address: row.address, groups: new Map<string, ActivityRow[]>() };
    const org = organizationId(row) || row.name;
    const lessons = venue.groups.get(org) || [];
    lessons.push(row);
    venue.groups.set(org, lessons);
    venues.set(id, venue);
    organizations.add(org);
    mapped++;
  }
  return { places: Array.from(venues.values()), organizations: organizations.size, mapped };
}

export type View = {
  map: boolean;
  camera?: Camera;
  selected?: string;
  zone?: Zone;
  scroll?: number;
  target?: string;
};
export const sessionKey = (id: string) => 'aktivkids:map:v1:' + id;
export function restoreView(id: string): View | undefined {
  try {
    const view: View = JSON.parse(sessionStorage.getItem(sessionKey(id)) || 'null');
    if (!view || typeof view.map !== 'boolean' || !validZone(view.zone)) return;
    if (view.target !== undefined && typeof view.target !== 'string') return;
    if (view.scroll !== undefined && !Number.isFinite(view.scroll)) return;
    if (view.camera && (!isPoint(view.camera.center) || !Number.isFinite(view.camera.zoom))) return;
    return view;
  } catch { return; }
}

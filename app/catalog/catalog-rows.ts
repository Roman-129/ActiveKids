import { activities } from '../../lib/catalog-data';
import type { ActivityRow } from '../../lib/catalog-format';
import venues from '../../lib/catalog-venues.json';
import osm from '../../public/venues-osm.json';

// Соединяем независимо хранимые данные при сборке. Смена адреса требует новой сверки.
const links = new Map(venues.links.map(link => [link.slug, link]));
const points: Record<string, { lat: number; lon: number }> = osm.points;

export const catalogRows: ActivityRow[] = activities.map(({ slug, name, activity, address, listing, ages, ageTexts }) => {
  const link = links.get(slug);
  const point = link && link.address === address && points[link.venue];
  return {
    slug, name, activity, address, listing, ages, ageTexts,
    ...(point && { venue: { id: link.venue, point: [point.lon, point.lat] as [number, number] } }),
  };
});

import entries from './catalog-covers.json';
import activityEntries from './activity-covers.json';

export type Cover = {
  source: string;
  alt: string;
  illustration: boolean;
  credit?: string;
};

const covers = new Map<string, Cover>();
for (const { organizations, ...cover } of entries) {
  for (const name of organizations) {
    if (covers.has(name)) throw new Error('Повторная обложка для ' + name);
    covers.set(name, cover);
  }
}

export const reserveCover: Cover = {
  source: 'photos/cover-lobby.jpg',
  alt: 'Светлый холл со скамьёй у окна',
  illustration: true,
};

const activityCovers = new Map<string, Cover>();
for (const { activities, ...cover } of activityEntries) {
  for (const slug of activities) {
    if (activityCovers.has(slug)) throw new Error('Повторная обложка для ' + slug);
    activityCovers.set(slug, cover);
  }
}

export function activityCover({ slug, name }: { slug: string; name: string }) {
  return activityCovers.get(slug) ?? covers.get(name);
}

export function organizationCover(name: string) {
  return covers.get(name) ?? reserveCover;
}

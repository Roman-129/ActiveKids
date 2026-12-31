import ids from './organization-slugs.json';
import { pagePath } from './site-paths';

export const organizationIds: Record<string, string> = ids;

export function organizationId({ name, slug, address }: { name: string; slug: string; address: string }) {
  // У ФОК № 1 другой контакт. До сверки сохраняем отдельную карточку занятия.
  if (!address.trim() || slug === 'chempionika-v0rwvu') return;
  return organizationIds[name];
}

export function organizationHref(id: string, lesson: string, search: string) {
  const query = new URLSearchParams(search);
  query.set('lesson', lesson);
  if (!query.has('origin')) query.set('origin', lesson);
  return pagePath('/organizations/' + id) + '?' + query;
}

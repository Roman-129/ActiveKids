'use client';

import { useEffect, useState } from 'react';
import { categoryPath, filterKeys } from '../../lib/catalog-format';
import { pagePath } from '../../lib/site-paths';
import { Icon } from '../components/Icons';
import { organizationHref } from '../../lib/organization-links';

export function OrganizationLink({ id, slug, name }: { id: string; slug: string; name: string }) {
  const [href, setHref] = useState(organizationHref(id, slug, ''));
  useEffect(() => {
    setHref(organizationHref(id, slug, location.search));
  }, [id, slug]);
  return <a className="activity-organization" href={href} onClick={event => {
    event.currentTarget.href = organizationHref(id, slug, location.search);
  }}>{name}<Icon name="next" /></a>;
}

export function ReturnLink({ slug, category, guideLinks }: { slug: string; category: string; guideLinks: Record<string, string> }) {
  const [link, setLink] = useState({ href: categoryPath(category), label: 'К списку занятий' });
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    const guide = guideLinks[query.get('guide') || ''];
    if (typeof guide === 'string') {
      setLink({ href: guide, label: 'К подборке' });
      return;
    }
    const filters = new URLSearchParams();
    for (const key of filterKeys) {
      const value = query.get(key);
      if (value) filters.set(key, value);
    }
    // Ссылка из общего каталога не должна внезапно включить рубрику секции.
    const origin = query.get('from') === 'catalog' || filters.size ? '/catalog' : category ? categoryPath(category) : '/catalog';
    const ctx = query.get('ctx');
    if (ctx) filters.set('ctx', ctx);
    const map = query.get('view') === 'map';
    if (map) filters.set('view', 'map');
    const focus = query.get('origin') || slug;
    if (focus) filters.set('focus', focus);
    setLink({ href: origin + (filters.size ? '#' + filters : ''), label: map ? 'К карте' : 'К списку занятий' });
  }, [category, guideLinks, slug]);
  return <a className="return-link" id="return" href={pagePath(link.href)}><Icon name="back" /> <span>{link.label}</span></a>;
}

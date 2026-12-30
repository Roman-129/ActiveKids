'use client';

import { useEffect, useState } from 'react';
import { categoryPath, filterKeys } from '../../lib/catalog-format';
import { pagePath } from '../../lib/site-paths';
import { Icon } from '../components/Icons';

export function OrganizationLink({ slug, name }: { slug: string; name: string }) {
  const profile = pagePath('/organizations/multiskill');
  const [href, setHref] = useState(profile + '?lesson=' + slug + '&origin=' + slug);
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    query.set('lesson', slug);
    if (!query.has('origin')) query.set('origin', slug);
    setHref(profile + '?' + query);
  }, [profile, slug]);
  return <a className="activity-organization" href={href}>{name}<Icon name="next" /></a>;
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
    const origin = query.get('from') === 'catalog' || filters.size ? '/catalog' : categoryPath(category);
    filters.set('focus', query.get('origin') || slug);
    setLink({ href: `${origin}#${filters}`, label: 'К списку занятий' });
  }, [category, guideLinks, slug]);
  return <a className="return-link" id="return" href={pagePath(link.href)}><Icon name="back" /> <span>{link.label}</span></a>;
}

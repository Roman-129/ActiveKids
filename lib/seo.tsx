import type { Metadata } from 'next';
import { ageLabel, guidePath, guides, organizations, publicMode, site, sourceOrigin, topics } from './content';
import type { Guide } from './content';
import { imageAsset } from './images';

type PageInfo = { path: string; title: string; description: string; photo?: string; photoAlt?: string;
  index?: boolean; article?: boolean; publishedAt?: string; updatedAt?: string };

export function absolute(path: string) {
  return sourceOrigin ? new URL(path, sourceOrigin).href : path;
}

export function pageMetadata(info: PageInfo): Metadata {
  const { title, description, path, photo = 'photos/hero.jpg', photoAlt = 'Дети на прогулке', index = publicMode } = info;
  const image = { url: absolute(imageAsset(photo).og), width: 1200, height: 630, alt: photoAlt, type: 'image/jpeg' };
  const openGraph = { title, description, siteName: site.brand, locale: 'ru_RU', url: absolute(path), images: [image] };
  return {
    title, description,
    ...(sourceOrigin && { alternates: { canonical: absolute(path) } }),
    robots: { index, follow: true },
    openGraph: info.article ? { ...openGraph, type: 'article', publishedTime: info.publishedAt, modifiedTime: info.updatedAt } :
      { ...openGraph, type: 'website' },
  };
}

export type Crumb = { name: string; path: string; href?: string };

export function JsonLd({ value }: { value: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(value).replace(/</g, '\\u003c') }} />;
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const last = items.length - 1;
  return <>
    <nav className="breadcrumbs" aria-label="Хлебные крошки"><ol>
      {items.map((item, index) => <li key={item.path}>{index === last ? <span aria-current="page">{item.name}</span> :
        <a href={item.href ?? item.path}>{item.name}</a>}</li>)}
    </ol></nav>
    {sourceOrigin && <JsonLd value={{ '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1,
        name: item.name, item: absolute(item.path) })) }} />}
  </>;
}

export function ArticleSchema({ guide }: { guide: Guide }) {
  if (!sourceOrigin || !publicMode) return null;
  const topic = topics.find((entry) => entry.slug === guide.topic);
  return <JsonLd value={{ '@context': 'https://schema.org', '@type': 'BlogPosting',
    mainEntityOfPage: absolute(guidePath(guide)), headline: guide.title, description: guide.excerpt,
    image: [absolute(imageAsset(guide.cover).og)], inLanguage: 'ru',
    datePublished: guide.publishedAt, dateModified: guide.updatedAt || guide.publishedAt,
    ...(topic && { articleSection: topic.name }),
    ...(ageLabel(guide.minAge, guide.maxAge) && { audience: { '@type': 'PeopleAudience',
      suggestedMinAge: guide.minAge, suggestedMaxAge: guide.maxAge } }),
  }} />;
}

export const liveCatalog = publicMode && organizations.length > 0;
export const liveBlog = publicMode && guides.length > 0;

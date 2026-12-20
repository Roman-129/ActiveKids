import type { MetadataRoute } from 'next';
import { categoryPath, guidePath, guides, organizations, sectionPath, site, topicPath, topics } from '../lib/content';
import { absolutePage, liveBlog, liveCatalog } from '../lib/seo';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...(liveCatalog ? [
      { url: absolutePage('/') }, { url: absolutePage('/catalog') },
      ...site.categories.filter((category) => organizations.some((section) => section.category === category.slug))
        .map((category) => ({ url: absolutePage(categoryPath(category.slug)) })),
      ...organizations.map((organization) => ({ url: absolutePage(sectionPath(organization.slug)), lastModified: organization.updatedAt })),
    ] : []),
    ...(liveBlog ? [
      { url: absolutePage('/blog') }, ...topics.map((topic) => ({ url: absolutePage(topicPath(topic.slug)) })),
      ...guides.map((guide) => ({ url: absolutePage(guidePath(guide)), lastModified: guide.updatedAt || guide.publishedAt })),
    ] : []),
  ];
}

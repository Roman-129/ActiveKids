import type { MetadataRoute } from 'next';
import { categoryPath, guidePath, guides, organizations, sectionPath, site, topicPath, topics } from '../lib/content';
import { absolute, liveBlog, liveCatalog } from '../lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...(liveCatalog ? [
      { url: absolute('/') }, { url: absolute('/catalog') },
      ...site.categories.filter((category) => organizations.some((section) => section.category === category.slug))
        .map((category) => ({ url: absolute(categoryPath(category.slug)) })),
      ...organizations.map((organization) => ({ url: absolute(sectionPath(organization.slug)), lastModified: organization.updatedAt })),
    ] : []),
    ...(liveBlog ? [
      { url: absolute('/blog') }, ...topics.map((topic) => ({ url: absolute(topicPath(topic.slug)) })),
      ...guides.map((guide) => ({ url: absolute(guidePath(guide)), lastModified: guide.updatedAt || guide.publishedAt })),
    ] : []),
  ];
}

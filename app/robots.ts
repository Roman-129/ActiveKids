import type { MetadataRoute } from 'next';
import { absolute, liveBlog, liveCatalog } from '../lib/seo';

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' },
    ...(liveBlog || liveCatalog ? { sitemap: absolute('/sitemap.xml') } : {}) };
}

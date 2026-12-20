import type { MetadataRoute } from 'next';
import { absolute, liveBlog, liveCatalog } from '../lib/seo';
import { assetPath } from '../lib/site-paths';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' },
    ...(liveBlog || liveCatalog ? { sitemap: absolute(assetPath('/sitemap.xml')) } : {}) };
}

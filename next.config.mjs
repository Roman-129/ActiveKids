import { availableParallelism } from 'node:os';

const config = {
  experimental: { cpus: Math.min(4, availableParallelism()) },
  async redirects() {
    return [
      { source: '/index.html', destination: '/', permanent: true },
      { source: '/catalog.html', destination: '/catalog', permanent: true },
      { source: '/organization.html', has: [{ type: 'query', key: 'id', value: '(?<slug>[a-z0-9-]+)' }], destination: '/sections/:slug', permanent: true },
      { source: '/blog/byudzhet/kruzhki-do-2000', destination: '/blog/kruzhki-do-2000', permanent: true },
      { source: '/blog/byudzhet/kruzhki-do-2000/index.html', destination: '/blog/kruzhki-do-2000', permanent: true },
      { source: '/blog/byudzhet', destination: '/blog', permanent: true },
      { source: '/blog/byudzhet/index.html', destination: '/blog', permanent: true },
      { source: '/blog/index.html', destination: '/blog', permanent: true },
      { source: '/blog/:slug/index.html', destination: '/blog/:slug', permanent: true },
      { source: '/blog/:topic/:slug/index.html', destination: '/blog/:topic/:slug', permanent: true },
    ];
  },
};

export default config;

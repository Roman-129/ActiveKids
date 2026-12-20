const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { parseArgs } = require('node:util');

const root = path.join(__dirname, '..');
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

function createServer(directory = root) {
  return http.createServer((request, response) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    const { pathname, search } = new URL(request.url, 'http://localhost');
    const cleaned = pathname.replace(/\/index\.html$/, '').replace(/\/$/, '');
    const legacy = { '/blog/byudzhet': '/blog/', '/blog/byudzhet/kruzhki-do-2000': '/blog/kruzhki-do-2000' };
    if (Object.hasOwn(legacy, cleaned)) {
      response.writeHead(301, { Location: legacy[cleaned] + search }).end();
      return;
    }
    const topicOrArticle = /^\/blog(?:\/[a-z0-9-]+){0,2}$/.test(cleaned);
    const canonical = cleaned === '/blog' ? '/blog/' : cleaned;
    const file = topicOrArticle ? cleaned.slice(1) + '/index.html' :
      pathname === '/' ? 'index.html' : pathname.slice(1);
    const allowed = /^(?:blog\/|photos\/|fonts\/)?[a-z0-9-]+\.(?:html|css|js|jpg|woff2?|xml)$/.test(file) ||
      file === 'sitemap-blog.example.xml' || topicOrArticle;
    const absolute = path.join(directory, file);
    if (!allowed || !fs.statSync(absolute, { throwIfNoEntry: false })?.isFile()) {
      response.writeHead(404, { 'Content-Type': contentTypes['.html'] });
      response.end(request.method === 'HEAD' ? undefined :
        '<!doctype html><html lang="ru"><meta charset="utf-8"><title>Страница не найдена</title>' +
        '<h1>Страница не найдена</h1><p><a href="/blog/">Перейти в блог</a></p></html>');
      return;
    }
    if (topicOrArticle && canonical !== pathname) {
      response.writeHead(301, { Location: canonical + search }).end();
      return;
    }
    response.writeHead(200, {
      'Content-Type': contentTypes[path.extname(file)],
      'Cache-Control': 'no-store',
    });
    if (request.method === 'HEAD') response.end();
    else fs.createReadStream(absolute).pipe(response);
  });
}

if (require.main === module) {
  const { values } = parseArgs({ options: { root: { type: 'string' }, port: { type: 'string' } } });
  const server = createServer(values.root ? path.resolve(values.root) : root);
  server.listen(Number(values.port ?? '8080'), '127.0.0.1', () => {
    console.log('http://127.0.0.1:' + server.address().port + '/blog/');
  });
}

module.exports = { createServer };

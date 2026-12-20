const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { once } = require('node:events');
const { articlePath, buildBlog, loadSite } = require('./build-blog.cjs');
const { createServer } = require('./serve-blog.cjs');

const root = path.join(__dirname, '..');
const site = loadSite();
const pages = buildBlog(site);
const htmlFiles = [...pages.keys()].filter((file) => file.endsWith('.html'));
const titles = new Set();
const descriptions = new Set();
for (const [file, content] of pages) {
  assert.equal(fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n'), content,
    'Пересоберите ' + file);
}
for (const file of htmlFiles) {
  const html = pages.get(file);
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.equal([...html.matchAll(/<h1>/g)].length, 1, file);
  titles.add(html.match(/<title>([^<]+)/)[1]);
  descriptions.add(html.match(/name="description" content="([^"]+)"/)[1]);
  for (const [, href] of html.matchAll(/(?:href|src)="([^"#?]+)(?:[#?][^"]*)?"/g)) {
    assert.ok(fs.existsSync(path.join(root, path.dirname(file), href)), file + ' → ' + href);
  }
}
assert.equal(titles.size, htmlFiles.length);
assert.equal(descriptions.size, htmlFiles.length);
for (const guide of site.guides) {
  const file = articlePath(guide).slice(1) + '/index.html';
  const html = pages.get(file);
  assert.ok(html.includes(guide.intro) && html.includes(guide.answer), file);
  assert.match(html, /Секции в подборке/);
  assert.match(html, /Хлебные крошки/);
  const topicLinks = [...html.matchAll(/href="([^"]+#topic=[^"]+)"/g)].map((match) =>
    new URL(match[1], 'https://example.test/' + file).href);
  const expected = 'https://example.test/blog/index.html#topic=' + guide.topic;
  assert.deepEqual(topicLinks, guide.topic ? [expected, expected] : [], file);
}
for (const topic of site.blogTopics) {
  const file = 'blog/' + topic.slug + '/index.html';
  const html = pages.get(file);
  assert.match(html, /id="topic-articles"/);
  const form = html.match(/<form class="blog-filters"[^>]+>.*?<\/form>/)?.[0];
  assert.ok(form, file);
  assert.doesNotMatch(form, /\bhidden\b/);
  assert.match(form, /<select name="age">/);
  assert.deepEqual([...form.matchAll(/<option value="([0-9]+)"/g)].map((match) => +match[1]),
    [2, 3, 4, 5, 6, 7, 8, 9, 10], file);
}
assert.equal(pages.size, 2 + site.blogTopics.length + site.guides.length);
assert.match(pages.get('blog/index.html'), /id="popular-title">Популярные/);
assert.equal([...pages.get('sitemap-blog.example.xml').matchAll(/<loc>/g)].length, htmlFiles.length);
assert.equal(buildBlog(site, 'https://example.test').size, 0, 'Демо закрыто от публикации');

// Проверяем режим публикации на копии данных в памяти.
const fixture = structuredClone(site);
const published = fixture.guides.find((guide) => guide.topic === 'tantsy');
published.demo = false;
published.published = true;
assert.equal(buildBlog(fixture, 'https://example.test').size, 0, 'Ссылки на демосекции блокируют публикацию');
for (const org of fixture.organizations.filter((o) => published.members.includes(o.slug))) {
  org.demo = false;
  org.published = true;
}
const live = buildBlog(fixture, 'https://example.test');
const liveMap = live.get('sitemap-blog.xml');
assert.deepEqual([...liveMap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]), [
  'https://example.test/blog/',
  'https://example.test/blog/tantsy',
  'https://example.test/blog/tantsy/tantsy-v-3-goda',
]);
for (const [file, html] of live) {
  if (!file.endsWith('.html')) continue;
  const url = html.match(/rel="canonical" href="([^"]+)"/)[1];
  assert.ok(liveMap.includes('<loc>' + url + '</loc>'));
  assert.doesNotMatch(html, /noindex|example\.com/);
  const schemas = [...html.matchAll(/type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  if (file !== 'blog/index.html') assert.ok(schemas.some((s) => s['@type'] === 'BreadcrumbList'));
  if (file.includes('tantsy-v-3-goda')) assert.ok(schemas.some((s) => s['@type'] === 'BlogPosting'));
}

async function checkRoutes() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const base = 'http://127.0.0.1:' + server.address().port;
    const checks = [
      ['/blog/', 200], ['/blog/index.html', 301, '/blog/'],
      ...site.guides.flatMap((guide) => {
        const page = articlePath(guide);
        const topic = '/blog/' + guide.topic;
        return [[page, 200], [page + '/index.html', 301, page],
          ...(guide.topic ? [[topic, 200], [topic + '/', 301, topic]] : [])];
      }),
      ['/blog/unknown', 404], ['/blog/tantsy/unknown/index.html', 404], ['/sitemap-blog.example.xml', 200],
    ];
    await Promise.all(checks.map(async ([url, status, location]) => {
      const res = await fetch(base + url, { redirect: 'manual' });
      assert.equal(res.status, status, url);
      if (location) assert.equal(res.headers.get('Location'), location, url);
      await res.text();
    }));
    console.log('OK · ' + htmlFiles.length + ' страниц блога, ссылки, метаданные, XML-карта и HTTP-маршруты');
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}
checkRoutes().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

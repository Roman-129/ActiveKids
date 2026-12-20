const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../out');
const basePath = process.env.GITHUB_PAGES_BASE_PATH;
const origin = new URL(process.env.SITE_URL).origin;
assert.match(basePath, /^(?:\/[\w.-]+)*$/);

function htmlFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(file);
    return entry.name.endsWith('.html') ? [file] : [];
  });
}

function checkReference(reference, file) {
  const url = new URL(reference.replaceAll('&amp;', '&'), origin);
  assert.ok(url.pathname.startsWith(basePath + '/'), `${file} → ${reference} выходит за адрес сайта`);
  const relative = decodeURIComponent(url.pathname.slice(basePath.length + 1));
  const target = path.join(root, relative);
  const served = url.pathname.endsWith('/') ? path.join(target, 'index.html') : target;
  assert.ok(fs.existsSync(served) && fs.statSync(served).isFile(), `${file} → ${reference} отсутствует в экспорте`);
}

const main = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert.ok(main.includes(`poster="${basePath}/hero/football.webp"`), 'У видео нет постера');
for (const file of ['football.mp4', 'football-mobile.mp4']) {
  assert.ok(main.includes(`src="${basePath}/hero/${file}"`), `Нет источника ${file}`);
}
for (const file of ['catalog/index.html', 'blog/index.html', '404.html', 'robots.txt', 'sitemap.xml']) {
  assert.ok(fs.existsSync(path.join(root, file)), `Экспорт не содержит ${file}`);
}

const pages = htmlFiles(root);
for (const file of pages) {
  const html = fs.readFileSync(file, 'utf8').replace(/<link\s+rel="preconnect"[^>]*>/g, '');
  for (const match of html.matchAll(/\b(?:href|src|poster|action)="(\/(?!\/)[^"]*)"/g)) checkReference(match[1], file);
  for (const match of html.matchAll(/\bsrcSet="([^"]+)"/gi)) {
    for (const candidate of match[1].split(',')) {
      const url = candidate.trim().split(/\s+/)[0];
      if (url.startsWith('/')) checkReference(url, file);
    }
  }
  for (const match of html.matchAll(/<link rel="canonical" href="([^"]+)"/g)) {
    assert.equal(new URL(match[1]).origin, origin);
    checkReference(match[1], file);
  }
}

function writeRedirect(file, fallback, script) {
  const target = path.join(root, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="robots" content="noindex, follow">
<title>Страница переехала · АктивКидс</title><script>${script}</script><p>Страница переехала. <a href="${fallback}">Открыть новую страницу</a>.</p></html>`);
}

// GitHub Pages serves static HTML, so preserve existing links without server redirects.
const catalog = basePath + '/catalog/';
const blog = basePath + '/blog/';
const sections = basePath + '/sections/';
const sectionsDir = path.join(root, 'sections');
const slugs = fs.existsSync(sectionsDir) ? fs.readdirSync(sectionsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(sectionsDir, entry.name, 'index.html')))
  .map((entry) => entry.name) : [];
writeRedirect('catalog.html', catalog, `location.replace(${JSON.stringify(catalog)} + location.search + location.hash)`);
writeRedirect('organization.html', catalog, `const query = new URLSearchParams(location.search);
const id = query.get('id');
query.delete('id');
const destination = ${JSON.stringify(slugs)}.includes(id) ? ${JSON.stringify(sections)} + id + '/' : ${JSON.stringify(catalog)};
location.replace(destination + (query.size ? '?' + query : '') + location.hash)`);
writeRedirect('blog/byudzhet/index.html', blog, `location.replace(${JSON.stringify(blog)} + location.hash)`);
const budgetPath = fs.existsSync(path.join(root, 'blog/kruzhki-do-2000/index.html')) ? blog + 'kruzhki-do-2000/' : blog;
writeRedirect('blog/byudzhet/kruzhki-do-2000/index.html', budgetPath, `location.replace(${JSON.stringify(budgetPath)} + location.hash)`);

console.log(`OK · ${pages.length} HTML-файлов, ссылки, изображения и видео. Добавлены 4 страницы для старых адресов.`);

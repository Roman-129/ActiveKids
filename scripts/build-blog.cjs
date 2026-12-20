const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parseArgs } = require('node:util');

const root = path.join(__dirname, '..');
const escape = (value) => String(value).replace(/[&<>"']/g, (char) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
));
const json = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const blogPath = '/blog/';
const topicListId = 'topic-articles';
const topicPath = (topic) => blogPath + topic;
const articlePath = (guide) => blogPath + (guide.topic ? guide.topic + '/' : '') + guide.slug;
const localFile = (url) => url.slice(1).replace(/\/$/, '') + '/index.html';
const ages = Array.from({ length: 9 }, (_, index) => index + 2);
const coversAge = (guide, age) => age >= guide.minAge && age <= guide.maxAge;
const topicAgeRules = ages.map((age) =>
  '#' + topicListId + ':has(form:not([data-filters-ready]) option[value="' + age + '"]:checked) ' +
  '[data-filter-ages]:not([data-filter-ages~="' + age + '"])').join(',\n    ') + ' { display: none; }';
const ageLabel = (min, max = min) => (min === max ? min : min + '–' + max) + (max < 5 ? ' года' : ' лет');
const plural = new Intl.PluralRules('ru');
const articleForms = { one: 'статья', few: 'статьи', many: 'статей', other: 'статей' };
const amount = (count) => count + ' ' + articleForms[plural.select(count)];
const verified = (entry) => entry?.published === true && entry.demo === false;

function loadSite() {
  return vm.runInNewContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8') + '\nsite', {}, {
    timeout: 2000,
  });
}

function validate(site) {
  const topics = new Set();
  const categories = new Set(site.categories.map((category) => category.slug));
  for (const topic of site.blogTopics) {
    if (!categories.has(topic.slug) || topics.has(topic.slug) || !topic.heading || !topic.intro) {
      throw new Error('Проверьте рубрику ' + topic.slug);
    }
    topics.add(topic.slug);
  }
  const orgs = new Set(site.organizations.map((org) => org.slug));
  const slugs = new Set();
  for (const guide of site.guides) {
    const hasAge = guide.minAge !== undefined || guide.maxAge !== undefined;
    if (!slugPattern.test(guide.slug) || slugs.has(guide.slug) ||
        (guide.topic ? !categories.has(guide.topic) : categories.has(guide.slug)) ||
        (hasAge && (!ages.includes(guide.minAge) || !ages.includes(guide.maxAge) || guide.minAge > guide.maxAge)) ||
        !/^photos\/[a-z0-9-]+\.jpg$/.test(guide.cover) || !guide.coverAlt ||
        !fs.existsSync(path.join(root, guide.cover)) || !guide.members.every((id) => orgs.has(id))) {
      throw new Error('Проверьте данные статьи ' + guide.slug);
    }
    slugs.add(guide.slug);
  }
}

function sitemap(origin, entries) {
  const rows = entries.map(({ url, lastmod }) =>
    '  <url><loc>' + escape(origin + url) + '</loc>' +
    (lastmod ? '<lastmod>' + escape(lastmod) + '</lastmod>' : '') + '</url>');
  return ['<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...rows, '</urlset>', ''].join('\n');
}

function buildBlog(site, origin = '') {
  validate(site);
  const pages = new Map();
  const organizations = new Map(site.organizations.map((org) => [org.slug, org]));
  const guides = origin ? site.guides.filter((guide) =>
    verified(guide) && guide.members.every((id) => verified(organizations.get(id)))) : site.guides;
  const topics = site.categories.filter((category) => guides.some((guide) => guide.topic === category.slug))
    .map((category) => {
      const editorial = site.blogTopics.find((topic) => topic.slug === category.slug);
      return { slug: category.slug, title: category.name,
        heading: editorial?.heading || category.name + ' для детей в Йошкар-Оле',
        intro: editorial?.intro || 'Статьи и подборки занятий для родителей в Йошкар-Оле.' };
    });
  if (!guides.length) return pages;

  const entries = [{ url: blogPath }];
  const blogName = 'Блог о детских занятиях';
  const blogSummary = 'Подборки кружков и секций в Йошкар-Оле. Выбирайте по теме и возрасту ребёнка.';
  const brand = escape(site.brand);

  function links(url) {
    const home = path.posix.relative(path.posix.dirname(localFile(url)), '.');
    const asset = (name) => origin ? '/' + name : home + '/' + name;
    const href = (target) => origin ? target : asset(localFile(target));
    return { asset, href };
  }

  function breadcrumb(items, href) {
    return '<nav class="breadcrumbs" aria-label="Хлебные крошки"><ol>' +
      items.map(([name, url], i) => '<li>' + (i < items.length - 1
        ? '<a href="' + escape(href(url)) + '">' + escape(name) + '</a>'
        : '<span aria-current="page">' + escape(name) + '</span>') + '</li>').join('') + '</ol></nav>';
  }

  function page(url, title, description, content, { cover, kind = 'website', trail = [], filters = false, topicFilter = false, guide } = {}) {
    const { asset, href } = links(url);
    const absolute = (value) => origin + value;
    const fullTitle = title + ' · ' + site.brand;
    const schemas = [];
    if (origin && trail.length) {
      schemas.push({
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        itemListElement: trail.map(([name, route], i) => ({
          '@type': 'ListItem', position: i + 1, name, item: absolute(route),
        })),
      });
    }
    if (origin && guide) {
      schemas.push({
        '@context': 'https://schema.org', '@type': 'BlogPosting',
        mainEntityOfPage: absolute(url), headline: title, description,
        image: [absolute('/' + cover)], inLanguage: 'ru',
        ...(guide.publishedAt && { datePublished: guide.publishedAt }),
        ...(guide.updatedAt && { dateModified: guide.updatedAt }),
      });
    }
    const image = cover && (origin ? absolute('/' + cover) : asset(cover));
    pages.set(localFile(url), '<!doctype html>\n<html lang="ru">\n<head>\n' +
      '  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n' +
      '  <title>' + escape(fullTitle) + '</title>\n' +
      '  <meta name="description" content="' + escape(description) + '">\n' +
      (origin ? '  <link rel="canonical" href="' + escape(absolute(url)) + '">\n' : '  <meta name="robots" content="noindex">\n') +
      '  <meta property="og:type" content="' + kind + '">\n' +
      '  <meta property="og:title" content="' + escape(fullTitle) + '">\n' +
      '  <meta property="og:description" content="' + escape(description) + '">\n' +
      (image ? '  <meta property="og:image" content="' + escape(image) + '">\n' : '') +
      (origin ? '  <meta property="og:url" content="' + escape(absolute(url)) + '">\n' : '') +
      schemas.map((schema) => '  <script type="application/ld+json">' + json(schema) + '</script>\n').join('') +
      '  <link rel="stylesheet" href="' + asset('styles.css') + '">\n' +
      '  <link rel="stylesheet" href="' + asset('blog/blog.css') + '">\n' +
      (topicFilter ? '  <style>\n    ' + topicAgeRules + '\n  </style>\n' : '') +
      (filters ? '  <script defer src="' + asset('blog/filters.js') + '"></script>\n' : '') +
      '</head>\n<body class="blog-page" id="top">\n<div class="wrap">\n' +
      '  <header class="blog-header"><a class="brand" href="' + asset('index.html') + '">' + brand + '</a>' +
      '<nav aria-label="Основная навигация"><a href="' + asset('catalog.html') + '">Секции</a>' +
      '<a href="' + href(blogPath) + '"' + (url === blogPath ? ' aria-current="page"' : '') + '>Блог</a></nav></header>\n' +
      '  <main>\n' + content + '\n  </main>\n' +
      '  <footer class="blog-footer"><span>' + brand + ' · ' + escape(site.city) +
      '</span><a class="up" href="#top">Наверх ↑</a></footer>\n</div>\n</body>\n</html>\n');
  }

  function picture(guide, asset, hero = false) {
    return '<img src="' + escape(asset(guide.cover)) + '" alt="' + escape(guide.coverAlt) + '"' +
      (hero ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async">';
  }

  function card(guide, { asset, href }, { filterable = false, topicFilter = false } = {}) {
    const topic = topics.find((item) => item.slug === guide.topic);
    const label = [topic?.title, guide.minAge === undefined ? '' : ageLabel(guide.minAge, guide.maxAge)].filter(Boolean).join(' · ');
    const tags = filterable ? ' data-article data-topic="' + (guide.topic || '') + '" data-min-age="' +
      (guide.minAge ?? '') + '" data-max-age="' + (guide.maxAge ?? '') + '"' : '';
    const ageTags = topicFilter ? ' data-filter-ages="' + ages.filter((age) => coversAge(guide, age)).join(' ') + '"' : '';
    return '        <article class="blog-card"' + tags + ageTags + '><a class="blog-card-link" href="' +
      href(articlePath(guide)) + '">' + picture(guide, asset) +
      '<div class="blog-card-content">' + (label ? '<p class="blog-kicker">' + escape(label) + '</p>' : '') +
      '<h3>' + escape(guide.cardTitle) + '</h3><p>' + escape(guide.excerpt) +
      '</p><span class="blog-read" aria-hidden="true">Читать <span>→</span></span></div></a></article>\n';
  }

  function ageOptions() {
    return '<option value="">Любой возраст</option>' + ages.map((age) =>
      '<option value="' + age + '">' + ageLabel(age) + '</option>').join('');
  }

  function filterBar(showTopics) {
    return '<form class="blog-filters" id="blog-filters" aria-label="Фильтры статей"' + (showTopics ? ' hidden' : '') + '>' +
      (showTopics ? '<label>Тема<select name="topic"><option value="">Все темы</option>' +
        topics.map((topic) => '<option value="' + topic.slug + '">' + escape(topic.title) + '</option>').join('') +
        '</select></label>' : '') +
      '<label>Возраст ребёнка<select name="age">' + ageOptions() + '</select></label>' +
      '<button class="blog-reset" type="reset">Сбросить</button></form>';
  }

  function listing(items, urls, title, topicFilter = false) {
    const attrs = topicFilter ? ' id="' + topicListId + '"' : '';
    const emptyAges = ages.filter((age) => !items.some((guide) => coversAge(guide, age))).join(' ');
    const emptyAttrs = topicFilter ? ' data-filter-ages="' + emptyAges + '"' : ' hidden';
    return '    <section class="blog-section" aria-labelledby="articles-title"' + attrs + '>\n' +
      '      <div class="blog-section-head"><h2 id="articles-title">' + title +
      '</h2><p data-result-count role="status">' + amount(items.length) + '</p></div>\n' +
      (topicFilter ? '      ' + filterBar(false) + '\n' : '') +
      '      <div class="blog-grid">' + items.map((guide) => card(guide, urls, { filterable: true, topicFilter })).join('') + '</div>\n' +
      '      <div class="blog-empty"' + emptyAttrs + '><p>Для этих условий пока нет статей.</p>' +
      '<button type="reset" form="blog-filters" class="blog-reset">Сбросить фильтры</button></div>\n' +
      '    </section>';
  }

  const home = links(blogPath);
  const popular = guides.filter((guide) => guide.popular).slice(0, 3);
  const homeContent = [
    '    <section class="blog-banner"><h1>' + blogName + '</h1><p>' + blogSummary + '</p></section>',
    '    ' + filterBar(true),
    popular.length ? '    <section class="blog-section" data-unfiltered aria-labelledby="popular-title">' +
      '<div class="blog-section-head"><h2 id="popular-title">Популярные</h2><p>Выбор редакции</p></div>' +
      '<div class="blog-grid">' + popular.map((guide) => card(guide, home)).join('') + '</div></section>' : '',
    '    <nav class="blog-section" data-unfiltered aria-labelledby="topics-title">' +
      '<h2 id="topics-title">Рубрики</h2><ul class="topic-links">' + topics.map((topic) =>
        '<li><a href="' + home.href(topicPath(topic.slug)) + '"><strong>' + escape(topic.title) + '</strong><span>' +
        amount(guides.filter((guide) => guide.topic === topic.slug).length) +
        '</span><span class="topic-arrow" aria-hidden="true">→</span></a></li>').join('') + '</ul></nav>',
    listing(guides, home, 'Все статьи'),
  ].join('\n');
  page(blogPath, blogName, blogSummary, homeContent, { cover: guides[0].cover, filters: true });

  for (const topic of topics) {
    const url = topicPath(topic.slug);
    const urls = links(url);
    const items = guides.filter((guide) => guide.topic === topic.slug);
    const trail = [['Блог', blogPath], [topic.title, url]];
    const content = [
      breadcrumb(trail, urls.href),
      '    <section class="blog-banner topic-banner"><h1>' + escape(topic.heading) + '</h1><p>' +
        escape(topic.intro) + '</p></section>',
      listing(items, urls, 'Подборки по теме', true),
    ].join('\n');
    page(url, topic.heading, topic.intro, content, { trail, cover: items[0].cover, filters: true, topicFilter: true });
    entries.push({ url });
  }

  for (const guide of guides) {
      const topic = topics.find((item) => item.slug === guide.topic);
      const url = topic && topicPath(topic.slug);
      const articleUrl = articlePath(guide);
      const urls = links(articleUrl);
      const related = guides.filter((item) => item !== guide).sort((a, b) => {
        const score = (item) => 20 * Number(!!guide.topic && item.topic === guide.topic) +
          (Math.max(0, Math.min(item.maxAge, guide.maxAge) - Math.max(item.minAge, guide.minAge) + 1) || 0);
        return score(b) - score(a);
      }).slice(0, 2);
      const articleTrail = [['Блог', blogPath], ...(topic ? [[topic.title, url]] : []), [guide.title, articleUrl]];
      const topicLink = topic && urls.href(blogPath) + '#topic=' + topic.slug;
      const articleAge = guide.minAge === undefined ? '' : ageLabel(guide.minAge, guide.maxAge);
      const badge = [topic ? '<a href="' + topicLink + '">' + escape(topic.title) + '</a>' : '', articleAge].filter(Boolean).join(' · ');
      const orgLink = (org) => {
        const query = new URLSearchParams({ id: org.slug, guide: guide.slug });
        const tuition = org.monthlyPriceRub === 0 ? 'Бесплатно' : org.monthlyPriceRub.toLocaleString('ru-RU') + ' ₽/мес.';
        return '<li><a href="' + urls.asset('organization.html') + '?' + escape(query) + '">' +
          '<strong>' + escape(org.name) + '</strong><span>' + ageLabel(org.minAge, org.maxAge) + ' · ' +
          escape(org.district) + '</span><span>' + escape(tuition) + ' · ' + escape(org.schedule) + '</span></a></li>';
      };
      const back = '<a class="blog-back" href="' + urls.href(blogPath) + '"><span aria-hidden="true">←</span> Весь блог</a>';
      const content = [
        breadcrumb(articleTrail, (target) => target === url ? topicLink : urls.href(target)),
        '    <article class="blog-article">',
        '      <header class="article-hero"><div>' + (badge ? '<p class="blog-kicker">' + badge + '</p>' : '') + '<h1>' +
          escape(guide.title) + '</h1><p class="article-excerpt">' + escape(guide.excerpt) + '</p>' +
          back + '</div>' + picture(guide, urls.asset, true) + '</header>',
        !origin && (guide.demo || !guide.members.every((id) => verified(organizations.get(id))))
          ? '      <p class="blog-demo">Демонстрационная подборка. Секции, цены и расписание приведены для примера.</p>' : '',
        '      <div class="article-layout"><div class="article-body">',
        '        <section class="article-answer"><h2>Коротко</h2><p>' + escape(guide.intro) + '</p></section>',
        '        <section><h2>Что выбрать</h2><p>' + escape(guide.text) + '</p></section>',
        '        <section><h2>' + escape(guide.question) + '</h2><p>' + escape(guide.answer) + '</p></section>',
        '        <section><h2>Перед первым занятием</h2><p>' + escape(guide.tip) + '</p></section>',
        '      </div>' + (guide.members.length ? '<aside class="article-aside" aria-labelledby="mentioned">' +
          '<h2 id="mentioned">Секции в подборке</h2><ul>' +
          guide.members.map((id) => orgLink(organizations.get(id))).join('') + '</ul></aside>' : '') + '</div>',
        '    </article>',
        related.length ? '    <section class="blog-section related" aria-labelledby="related-title">' +
          '<h2 id="related-title">Читайте также</h2><div class="blog-grid">' +
          related.map((item) => card(item, urls)).join('') + '</div></section>' : '',
        '    <div class="article-end">' + back + '</div>',
      ].join('\n');
      const description = guide.title + ' ' + guide.excerpt;
      page(articleUrl, guide.title, description, content, {
        trail: articleTrail, cover: guide.cover, kind: 'article', guide,
      });
      entries.push({ url: articleUrl, lastmod: guide.updatedAt || guide.publishedAt });
  }
  if (origin) pages.set('sitemap-blog.xml', sitemap(origin, entries));
  else pages.set('sitemap-blog.example.xml', sitemap('https://example.com', entries).replace(
    '\n<urlset', '\n<!-- Пример карты блога. Домен и демонстрационные страницы не предназначены для отправки в поиск. -->\n<urlset',
  ));
  return pages;
}

function run() {
  const { values } = parseArgs({ options: { 'site-url': { type: 'string' }, out: { type: 'string' } } });
  if (Boolean(values['site-url']) !== Boolean(values.out)) {
    throw new Error('Для публичной сборки укажите --site-url и --out.');
  }
  let origin = '';
  let directory = root;
  if (values['site-url']) {
    const url = new URL(values['site-url']);
    if (url.protocol !== 'https:' || url.href !== url.origin + '/' ||
        /^(?:example\.com|localhost)$|\.test$/.test(url.hostname)) {
      throw new Error('Укажите HTTPS-адрес рабочего сайта без пути, например адрес вашего домена.');
    }
    origin = url.origin;
    directory = path.resolve(root, values.out);
    if (fs.existsSync(directory) && fs.readdirSync(directory).length) {
      throw new Error('Папка публичной сборки должна быть пустой.');
    }
  }
  const pages = buildBlog(loadSite(), origin);
  if (!pages.size) throw new Error('Публичных статей пока нет. Проверьте статус статей и связанных секций.');
  if (origin) {
    for (const file of ['blog/blog.css', 'blog/filters.js']) {
      pages.set(file, fs.readFileSync(path.join(root, file), 'utf8'));
    }
  }
  for (const [file, content] of pages) {
    const destination = path.join(directory, file);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, content);
  }
  console.log('Собрано страниц блога: ' + [...pages.keys()].filter((file) => file.endsWith('.html')).length);
}

if (require.main === module) {
  try {
    run();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { articlePath, buildBlog, loadSite };

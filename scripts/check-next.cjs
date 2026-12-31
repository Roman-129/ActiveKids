const assert = require('node:assert/strict');
const sharp = require('sharp');
const site = require('../data.js');
const categories = require('../lib/catalog-categories.json');
const activities = require('../lib/catalog-activities.json');
const organizationIds = require('../lib/organization-slugs.json');
const covers = require('../lib/catalog-covers.json');
const activityCovers = require('../lib/activity-covers.json');
const images = require('../lib/image-sizes.json');

const base = process.env.CHECK_URL || 'http://127.0.0.1:3000';
const origin = process.env.SITE_URL;
const pathFor = (guide) => `/blog/${guide.topic ? guide.topic + '/' : ''}${guide.slug}`;
const escaped = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const includesText = (html, text) => html.includes(escaped(text));

async function request(path, status) {
  const response = await fetch(new URL(path, base), { redirect: 'manual' });
  assert.equal(response.status, status, path);
  return response;
}

async function check() {
  assert.equal(categories.length, 10);
  assert.equal(categories.flatMap((category) => category.subcategories).length, 36);
  assert.equal(new Set(activities.map((activity) => activity.slug)).size, activities.length);
  const coverByName = new Map();
  for (const cover of covers) {
    assert.ok(images[cover.source], cover.source);
    assert.ok(cover.alt.trim(), cover.source);
    if (!cover.illustration) assert.ok(cover.credit, cover.source);
    for (const name of cover.organizations) {
      assert.ok(!coverByName.has(name), name);
      coverByName.set(name, cover);
    }
  }
  for (const { name } of activities) assert.ok(coverByName.has(name), name);
  const coverBySlug = new Map();
  for (const cover of activityCovers) {
    assert.ok(images[cover.source], cover.source);
    assert.ok(cover.alt.trim(), cover.source);
    for (const slug of cover.activities) {
      assert.ok(activities.some(item => item.slug === slug), slug);
      assert.ok(!coverBySlug.has(slug), slug);
      coverBySlug.set(slug, cover);
    }
  }
  for (const { listing, sources, website, slug } of activities) {
    assert.ok(sources.length, slug);
    for (const link of [...sources, ...(website ? [website] : [])]) assert.match(new URL(link).protocol, /^https?:$/);
    for (const [parent, children] of Object.entries(listing)) {
      const category = categories.find(({ slug }) => slug === parent);
      assert.ok(category && children.every((child) => category.subcategories.some(({ slug }) => slug === child)), slug);
    }
  }
  const legacy = { futbol: ['sport', 'futbol'], shakhmaty: ['shakhmaty-i-logika', 'shakhmaty'],
    penie: ['muzyka-i-vokal', 'vokal'], robototekhnika: ['programmirovanie', 'robototekhnika'] };
  const directories = categories.map(({ slug }) => [slug, slug]);
  const [first] = activities;
  const profiles = Object.entries(organizationIds);
  assert.equal(new Set(Object.values(organizationIds)).size, profiles.length);
  assert.deepEqual(new Set(Object.keys(organizationIds)), new Set(activities.map(item => item.name)));
  const pages = [
    { path: '/', text: 'Найдите подходящее занятие', link: '/catalog/sport' },
    { path: '/catalog', text: first.activity, link: `/sections/${first.slug}?from=catalog` },
    { path: '/blog', text: 'Три кружка до 2 000 ₽ в месяц', link: '/blog/kruzhki-do-2000' },
    ...[...directories, ...Object.entries(legacy).map(([slug, keys]) => [slug, ...keys])]
      .map(([slug, parent, child]) => {
        const category = categories.find((item) => item.slug === parent);
        const activity = activities.find((item) => item.listing[parent] && (!child || item.listing[parent].includes(child)));
        return { path: `/catalog/${slug}`, text: `${category.name} в Йошкар-Оле`,
          link: `/sections/${activity.slug}?` };
      }),
    ...profiles.map(([name, id]) => ({
      path: '/organizations/' + id, text: name, link: '/sections/' + activities.find(item =>
        item.name === name && (id !== 'multiskill' || item.listing.tantsy)).slug,
    })),
    ...activities.map((activity) => ({ path: `/sections/${activity.slug}`, text: activity.activity, link: activity.sources[0] })),
    ...site.organizations.map((organization) => ({ path: `/sections/${organization.slug}`, text: organization.description,
      link: `/catalog/${organization.category}` })),
    ...site.blogTopics.map((topic) => ({ path: `/blog/${topic.slug}`, text: topic.intro,
      link: pathFor(site.guides.find((guide) => guide.topic === topic.slug)) })),
    ...site.guides.map((guide) => ({ path: pathFor(guide), text: guide.intro,
      link: guide.topic ? `/blog#topic=${guide.topic}` : '/blog', guide })),
  ];
  const titles = new Set();
  const descriptions = new Set();
  const photos = new Set();
  for (const { path, text, link, guide } of pages) {
    const html = await (await request(path, 200)).text();
    const body = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<!--[^]*?-->/g, '');
    assert.equal([...body.matchAll(/<h1(?:\s|>)/g)].length, 1, path);
    if (path === '/') {
      const heading = body.match(/<h1\b[^>]*>(.*?)<\/h1>/s)?.[1].replace(/<[^>]+>/g, '');
      assert.equal(heading, 'Найдите подходящее занятие по футболу для вашего ребенка');
      assert.match(body, /<video\b[^>]*poster="\/hero\/football.webp"/);
      assert.match(body, /<form\b[^>]*id="search"/);
      for (const file of ['football-mobile.mp4', 'football.mp4', 'football.webp']) {
        const asset = await request('/hero/' + file, 200);
        assert.ok(Number(asset.headers.get('content-length')) > 0, file);
        await asset.body.cancel();
      }
    }
    assert.ok(includesText(body, text), `${path} · текст в HTML`);
    assert.ok(body.includes(`href="${escaped(link)}`), `${path} · ссылка ${link}`);
    if (path === '/catalog') assert.doesNotMatch(body, /href="\/sections\/kruto/);
    if (path.startsWith('/organizations/')) {
      const cover = coverByName.get(text);
      assert.equal(body.includes('<figcaption>Иллюстрация</figcaption>'), cover.illustration, path);
      if (text !== 'Multiskill') assert.ok(body.includes('src="/media/' + images[cover.source].slug + '.webp"'), path);
    }
    const lesson = activities.find(item => path === '/sections/' + item.slug);
    if (lesson && lesson.slug !== 'chempionika-v0rwvu') {
      const profile = '/organizations/' + organizationIds[lesson.name] + '?lesson=' + lesson.slug + '&origin=' + lesson.slug;
      assert.ok(body.includes('href="' + escaped(profile) + '"'), path);
    }
    if (path === '/catalog') {
      const cards = [...body.matchAll(/<article\b[^>]*id="org-([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
      assert.equal(cards.length, activities.length);
      for (const [, slug, card] of cards) {
        const activity = activities.find(item => item.slug === slug);
        const cover = coverBySlug.get(slug) ?? coverByName.get(activity.name);
        assert.ok(card.includes('src="/media/' + images[cover.source].slug + '.webp"'), slug);
        assert.doesNotMatch(card, /<figcaption/, slug);
      }
    }
    titles.add(body.match(/<title>([^<]+)<\/title>/)?.[1]);
    descriptions.add(body.match(/<meta name="description" content="([^"]+)"/)?.[1]);
    assert.match(body, /<meta name="robots" content="noindex, follow"/, path);
    if (origin) {
      const canonical = body.match(/rel="canonical" href="([^"]+)"/)?.[1];
      assert.ok(canonical && new URL(canonical).href === new URL(path, origin).href, `${path} · canonical`);
    }
    if (guide?.topic) assert.equal(body.match(new RegExp(`href="/blog#topic=${guide.topic}"`, 'g'))?.length, 2, path);
    if (guide && !guide.topic) assert.doesNotMatch(body, /Бюджет|byudzhet/);
    const photo = body.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
    assert.ok(photo, path);
    const override = coverBySlug.get(path.replace('/sections/', ''));
    if (override) {
      const { slug } = images[override.source];
      assert.ok(body.includes('src="/media/' + slug + '.webp"'), path);
      assert.equal(new URL(photo).pathname, '/media/' + slug + '-og.jpg');
      assert.ok(body.includes('<figcaption>Иллюстрация</figcaption>'), path);
    }
    photos.add(new URL(photo).pathname);
    for (const image of body.matchAll(/<img\b[^>]+>/g)) {
      assert.match(image[0], /src="\/media\/[^" ]+\.webp"/, path);
      assert.match(image[0], /\balt="[^"]+"/, path);
      assert.match(image[0], /\bwidth="\d+"/, path);
      assert.match(image[0], /\bheight="\d+"/, path);
    }
  }
  assert.equal(titles.size, pages.length);
  assert.equal(descriptions.size, pages.length);
  for (const photo of photos) {
    const response = await request(photo, 200);
    const { width, height } = await sharp(Buffer.from(await response.arrayBuffer())).metadata();
    assert.deepEqual([width, height], [1200, 630], photo);
  }
  for (const [route, destination] of [
    ['/index.html', '/'], ['/catalog.html', '/catalog'], ['/blog/', '/blog'],
    ['/blog/index.html', '/blog'], ['/blog/byudzhet', '/blog'],
    ['/blog/byudzhet/kruzhki-do-2000/index.html', '/blog/kruzhki-do-2000'],
    ['/blog/futbol/futbol-v-tsentre/index.html', '/blog/futbol/futbol-v-tsentre'],
    ['/organization.html?id=kruto', '/sections/kruto'],
  ]) {
    const result = await request(route, 308);
    assert.equal(new URL(result.headers.get('location'), base).pathname, destination, route);
  }
  for (const route of ['/organizations/missing', '/sections/missing', '/catalog/missing', '/blog/missing', '/blog/futbol/missing']) await request(route, 404);
  assert.doesNotMatch(await (await request('/sitemap.xml', 200)).text(), /<loc>/);
  assert.match(await (await request('/robots.txt', 200)).text(), /User-Agent: \*/i);
  console.log(`OK · ${pages.length} HTML-страниц, ${photos.size} OG-обложек, перенаправления, 404, robots и Sitemap`);
}

check().catch((error) => { console.error(error); process.exitCode = 1; });

// Запуск на работающем сайте с Playwright и Chrome. Адрес задаётся через CHECK_URL.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const base = process.env.CHECK_URL || 'http://127.0.0.1:3000';
const school = 'sportivnaya-shkola-po-futbolu-i-regbi';
const lesson = school + '-o6xvt8';
const catalog = base + '/catalog/sport/#subcategory=futbol&age=8';

async function check(browser, mobile) {
  const page = await browser.newPage({
    viewport: { width: mobile ? 320 : 1440, height: 820 },
    isMobile: mobile,
    hasTouch: mobile,
  });
  page.setDefaultTimeout(8000);
  const card = page.locator('#listing[data-ready=true] #org-' + lesson);
  const name = card.locator('.org-summary a');
  const activate = target => mobile ? target.tap() : target.click();

  async function checkDestination(path) {
    await page.waitForURL(url => url.pathname.replace(/\/$/, '') === path);
    const url = new URL(page.url());
    assert.equal(url.pathname.replace(/\/$/, ''), path);
    assert.equal(url.searchParams.get('category'), 'sport');
    assert.equal(url.searchParams.get('subcategory'), 'futbol');
    assert.equal(url.searchParams.get('age'), '8');
    if (path.startsWith('/organizations/')) {
      assert.equal(url.searchParams.get('lesson'), lesson);
      await page.locator('.pg-row[aria-current=true]').waitFor();
    }
  }

  async function back() {
    await activate(page.locator('#return'));
    await page.waitForURL(url => url.pathname.endsWith('/catalog') && url.hash.includes('focus=' + lesson));
    await name.waitFor();
    const filters = new URLSearchParams(new URL(page.url()).hash.slice(1));
    assert.equal(filters.get('focus'), lesson);
    assert.equal(filters.get('subcategory'), 'futbol');
    assert.equal(filters.get('age'), '8');
    assert.equal(await page.locator('#listing .activity-card').count(), 23);
    await page.waitForFunction(id => document.activeElement?.closest('article')?.id === 'org-' + id, lesson);
  }

  try {
    await page.goto(catalog);
    // Нажимаем именно между строками, а не по контурам букв.
    const long = 'sportivno-adaptivnaya-shkola-paralimpiyskogo-rezerva-respubliki';
    if (mobile) await page.goto(base + '/catalog#q=паралимпийского');
    const multiline = mobile ? page.locator('#listing[data-ready=true] #org-' + long + '-le4sps .org-summary a') : name;
    await multiline.scrollIntoViewIfNeeded();
    await page.evaluate(() => document.fonts.ready);
    const gap = await multiline.evaluate(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const lines = Array.from(range.getClientRects());
      const box = el.getBoundingClientRect();
      if (box.height < 44 || box.width < 44 || lines.length < 2) throw Error('Нужна двухстрочная ссылка от 44 px · ' + [box.width,box.height,lines.length]);
      const x = box.left + 8;
      const y = (lines[0].bottom + lines[1].top) / 2;
      if (document.elementFromPoint(x, y)?.closest('a') !== el) throw Error('Ссылку перекрывает карточка');
      return { x, y };
    });
    if (mobile) await page.touchscreen.tap(gap.x, gap.y);
    else await page.mouse.click(gap.x, gap.y);
    if (mobile) {
      await page.waitForURL(url => url.pathname === '/organizations/' + long);
      await page.goto(catalog);
      await activate(name);
    }
    await checkDestination('/organizations/' + school);
    await back();
    // На фото намеренно лежит область ссылки «Подробнее». Нажимаем по координатам.
    const photo = card.locator('.org-photo');
    await photo.scrollIntoViewIfNeeded();
    const box = await photo.boundingBox();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    if (mobile) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await checkDestination('/sections/' + lesson);
    await back();
    await activate(card.locator('.more'));
    await checkDestination('/sections/' + lesson);
    await back();
    if (!mobile) {
      await page.keyboard.press('Tab');
      await page.keyboard.press('Shift+Tab');
      assert.ok(await name.evaluate(el => el.matches(':focus-visible')));
      await page.keyboard.press('Enter');
      await checkDestination('/organizations/' + school);
      await back();
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      await checkDestination('/sections/' + lesson);
    }
    console.log('OK · ' + (mobile ? 'касание' : 'мышь и клавиатура'));
  } finally {
    await page.close();
  }
}

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    await check(browser, false);
    await check(browser, true);
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });

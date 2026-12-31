// Для настоящей карты требуются соединение с OpenFreeMap и Chrome с WebGL.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.CHECK_URL || 'http://127.0.0.1:3000';
const slug = 'planeta-vnvqh3';
const id = require('../lib/catalog-venues.json').links.find(x => x.slug === slug).venue;

async function check(browser, mobile) {
  const page = await browser.newPage({ viewport: { width: mobile ? 390 : 1440, height: 880 },
    isMobile: mobile, hasTouch: mobile });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const el = s => page.locator(s);
  const press = l => mobile ? l.tap() : l.click();
  const click = s => press(el(s));
  const command = name => press(page.getByRole('button', { name, exact: true }));
  const at = (x, y) => mobile ? page.touchscreen.tap(x,y) : page.mouse.click(x,y);
  const state = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('aktivkids:map:v1:' + history.state.catalogContext)));
  const ready = () => page.waitForSelector('.map-canvas:not(:has(+ .map-loading)) canvas', { timeout: 35000 });
  page.setDefaultTimeout(10000);
  try {
    await page.goto(base + '/catalog#q=Планета');
    await el('#listing[data-ready=true]').waitFor();
    assert.equal(await el('.activity-card').count(),3);
    await click('#show-map');
    await ready();
    assert.match(await el('.map-totals').innerText(), /3 площадки/);
    await click('#pin-' + id);
    await el('#venue-panel').waitFor();
    assert.match(await el('#venue-panel').innerText(), /Ураева, 4/);
    await click('#profile-' + slug);
    await page.waitForURL(/organizations\/planeta/);
    await el('.pg-row[aria-current=true]').waitFor();
    assert.equal(await el('.pg-address select').inputValue(),'бул. Ураева, 4');
    await click('#return');
    await ready();
    await el('#venue-panel').waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'profile-' + slug);
    await command('Закрыть площадку');
    await command('Радиус');
    await command('500 м');
    await el('.map-frame').scrollIntoViewIfNeeded();
    const box = await el('.map-canvas').boundingBox();
    await at(box.x+box.width/2,box.y+box.height/2);
    await el('.clear-zone').waitFor();
    assert.equal((await state()).zone.meters,500);
    for (const [name, value] of [['1 км',1000],['2 км',2000],['5 км',5000]]) {
      await command(name);
      assert.equal((await state()).zone.meters,value);
    }
    await command('Выделить область');
    await el('.map-frame').scrollIntoViewIfNeeded();

    for (const [x,y] of [[.05,.08],[.80,.08],[.90,.86],[.06,.86],[.05,.6]]) {
      await el('.map-frame').scrollIntoViewIfNeeded();
      const rect = await el('.map-canvas').boundingBox();
      await at(rect.x+rect.width*x,rect.y+rect.height*y);
    }
    await command('Шаг назад');
    assert.equal(await el('.point-list button').count(),4);
    await command('Готово');
    await el('.clear-zone').filter({hasText:'область'}).waitFor();
    const saved = await state();
    assert.equal(saved.zone.type, 'polygon');
    assert.equal(saved.zone.points.length,4);
    await command('Список');
    assert.equal(await el('#listing .activity-card').count(),Number((await el('#total').innerText()).split(' ')[0]));
    await click('#show-map');
    await ready();
    await page.reload();
    await ready();
    assert.deepEqual((await state()).zone, saved.zone);
    assert.ok(Math.abs((await state()).camera.zoom-saved.camera.zoom)<0.0001);
    await click('#pin-' + id);
    await click('#profile-' + slug);
    await el('.pg-row[aria-current=true]').waitFor();
    await el('.pg-address select').selectOption('ул. Лобачевского, 12');
    await press(el('.pg-row').first());
    await page.waitForURL(/sections\/planeta-h2xeef/);
    await click('#return');
    await ready();
    assert.deepEqual((await state()).zone, saved.zone);
    assert.equal((await state()).selected, id);
    await command('Закрыть площадку');
    await click('.clear-zone');
    await command('Все точки');
    await click('#pin-' + id);
    await click('#lesson-' + slug);
    await page.waitForURL(/sections\/planeta/);
    await page.goBack();
    await el('#venue-panel').waitFor();
    await ready();
    assert.equal((await state()).selected,id);
    await page.goto(base+'/catalog');
    await el('#listing[data-ready=true]').waitFor();
    await click('#show-map');
    await ready();
    assert.ok(await el('.venue-marker').count()>0);
    await command('Список');
    await click('#org-planeta-1ut997j .locate');
    await ready();
    assert.ok(await el('#venue-panel .venue-org').count() > 1);
    assert.equal(await el('#venue-panel .venue-lesson[href*="planeta-"]').count(),1);
    assert.match(await el('#venue-panel .venue-lesson[href*="planeta-"]').innerText(),/Мама и малыш/);
    await command('Закрыть площадку');
    await el('.maplibregl-ctrl-attrib').filter({hasText:'OpenStreetMap'}).waitFor();
    for(const width of [320,390,639,640,859,860,1024,1100,1101,1440]) {
      await page.setViewportSize({width,height:820});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), 'ширина '+width);
    }
    assert.deepEqual(errors,[]);
    console.log('OK · Карта, переходы, возврат, радиус, контур, ширины ·', mobile?'касания':'мышь');
  } finally { await page.close(); }
}

(async () => {
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage();
    await page.route('https://tiles.openfreemap.org/**',route => route.abort());
    await page.goto(base+'/catalog#view=map');
    await page.locator('.map-message').getByText('К списку').click({timeout:15000});
    assert.equal(await page.locator('#listing article').count(),326);
    await page.close();
    console.log('OK · Список без провайдера карты');
    await check(browser,false);
    await check(browser,true);
  } finally {await browser.close();}
})().catch(e => {console.error(e);process.exitCode=1});

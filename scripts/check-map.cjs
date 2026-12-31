// Без сети. Синтетические точки только в тестах геометрии.
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const { Geodesic } = require('geographiclib-geodesic');
function load(file) {
  const path = require.resolve(file);
  const js = ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const result = {};
  new Function('exports', 'require', js)(result, createRequire(path));
  return result;
}
const { inside, polygonError, validZone, outline, isPoint } = load('../lib/map-geometry.ts');
const { getCatalogResults } = load('../lib/catalog-format.ts');
const { links, pending } = require('../lib/catalog-venues.json');
const { points, license, source } = require('../public/venues-osm.json');
const rows = require('../lib/catalog-activities.json');
const center = [12, 45];
for (const meters of [500, 1000, 2000, 5000]) {
  const zone = { type: 'radius', center, meters };
  assert.ok(validZone(zone));
  for (const bearing of [0, 37, 90, 180, 270]) {
    for (const diff of [-1, 0, 1]) {
      const p = Geodesic.WGS84.Direct(center[1], center[0], bearing, meters + diff);
      assert.equal(inside([p.lon2,p.lat2], zone), diff <= 0);
    }
  }
  assert.ok(outline(zone).every(p => inside(p, zone)));
}
const area = { type: 'polygon', points: [[0,0],[4,0],[4,4],[2,2],[0,4]] };
assert.ok(validZone(area));
for (const p of [[0,0],[2,0],[2,2],[1,3],[1,1]]) assert.ok(inside(p, area));
for (const p of [[2,3],[2,-0.000001],[5,1]]) assert.ok(!inside(p, area));
for (const v of [[], [[1,1],[2,2]], [[0,0],[2,2],[0,2],[2,0]], [[0,0],[0,1],[0,0]], [[1,1],[2,2],[3,3]]])
  assert.ok(polygonError(v));
assert.ok(!validZone({ type: 'radius', center, meters: 1500 }));
assert.ok(!validZone({ type: 'polygon', points: [[0,0],[91,95],[1,1]] }));
assert.match(license, /odbl/);
assert.match(source, /openstreetmap/);
const index = new Map(links.map(l => [l.slug,l]));
assert.equal(index.size,links.length);
assert.equal(links.length + Object.keys(pending).length, rows.length);
assert.deepEqual(new Set(Object.keys(points)), new Set(links.map(l => l.venue)));
for (const row of rows) {
  const link = index.get(row.slug);
  assert.notEqual(Boolean(link), Object.hasOwn(pending,row.slug), row.slug);
  if (!link) continue;
  assert.equal(link.address, row.address);
  const p = points[link.venue];
  assert.ok(isPoint([p.lon,p.lat]) && p.lon > 47 && p.lon < 49 && p.lat > 56 && p.lat < 57);
  assert.match(p.object, /^(node|way|relation)\/[0-9]+$/);
  assert.doesNotMatch(row.address, /адрес (центра|музея|организации)/);
}
assert.ok(!index.has('chempionika-v0rwvu'));
assert.ok(!index.has('sportivnaya-shkola-po-futbolu-i-regbi-14jbx0b'));
assert.ok(index.has('titan-zfg85i'));
const planeta = rows.filter(r => r.name === 'Планета');
assert.equal(new Set(planeta.map(r => index.get(r.slug).venue)).size,3);
const green = index.get('planeta-1ut997j').venue;
const local = rows.filter(r => index.get(r.slug)?.venue === green);
assert.deepEqual(getCatalogResults({q:'планета'},local).visible.map(r => r.slug), ['planeta-1ut997j']);
assert.equal(getCatalogResults({category:'tantsy',subcategory:'khoreografiya',q:'планета'},local).visible.length,0);
assert.ok(new Set(local.map(r => r.name)).size > 1);
const multi = require('../lib/multiskill.json');
assert.equal(multi.lessons.length, rows.filter(r => r.name === 'Multiskill').length);
for (const l of multi.lessons) assert.equal(rows.find(r => r.slug === l.slug).address,multi.branches.find(b => b.id === l.branch).address);
assert.equal(getCatalogResults({category:'sport',subcategory:'plavanie,voleybol'},rows).visible.length,13);
assert.equal(getCatalogResults({category:'tantsy'},rows).visible.length,40);
assert.equal(getCatalogResults({category:'tantsy',subcategory:'khoreografiya'},rows).visible.length,17);
console.log('OK · Геометрия, границы, адреса, фильтры ·',Object.keys(points).length,'площадок,',links.length,'занятий, только в списке',Object.keys(pending).length);

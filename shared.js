const $ = (id) => document.getElementById(id),
  el = (t, s, c) => {
    const e = document.createElement(t);
    if (s) e.textContent = s;
    if (c) e.className = c;
    return e;
  };
const { organizations: orgs, categories: cats, guides } = site,
  price = (o) =>
    o.monthlyPriceRub ? o.monthlyPriceRub.toLocaleString('ru-RU') + ' ₽/мес.' : 'Бесплатно';
const norm = (s) => s.trim().toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ');
const getAge = () => Number($('age')?.value || 0);
const matches = (row, age) => !age || (row.minAge <= age && age <= row.maxAge);
function findList(cat = null, q = '', age = getAge()) {
  const t = norm(q),
    exact = cats.find((c) => c.aliases.includes(t));
  return orgs.filter((o) => {
    const c = cats.find((ct) => ct.slug === o.category);
    return (
      matches(o, age) &&
      (cat
        ? o.category === cat.slug
        : exact
          ? exact.slug === o.category
          : t
              .split(' ')
              .every((k) => norm([o.name, o.district, ...c.aliases].join(' ')).includes(k)))
    );
  });
}
function catalogResults({ category, age, q, min, max, trial, sort }) {
  const list = findList(null, q || '', Number(age) || 0).filter((o) =>
    (!category || o.category === category) &&
    (!min || o.monthlyPriceRub >= Number(min)) &&
    (max == null || max === '' || o.monthlyPriceRub <= Number(max)) &&
    (!trial || o.freeTrial === (trial === 'yes'))
  );
  if (sort === 'low') list.sort((a, b) => a.monthlyPriceRub - b.monthlyPriceRub);
  if (sort === 'high') list.sort((a, b) => b.monthlyPriceRub - a.monthlyPriceRub);
  return list;
}
const ages = (o) => o.minAge + '–' + o.maxAge + (o.maxAge < 5 ? ' года' : ' лет');
function organizationPhoto(o) {
  const category = cats.find((c) => c.slug === o.category);
  const img = el('img');
  img.src = o.photo || category.image;
  img.alt = o.photoAlt || category.imageAlt;
  return img;
}
function rating(o) {
  const score = o.reviews.reduce((sum, review) => sum + review.score, 0);
  return (score / o.reviews.length).toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function organizationLink(o, params = {}) {
  const query = new URLSearchParams({ id: o.slug });
  for (const [name, value] of Object.entries(params)) {
    if (value) query.set(name, value);
  }
  return 'organization.html?' + query;
}

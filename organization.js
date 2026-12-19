const query = new URLSearchParams(location.search);
const organization = orgs.find((o) => o.slug === query.get('id'));
const guide = guides.find((item) => item.slug === query.get('guide'));

function setupReturnLink(o) {
  const back = $('return');
  if (guide) {
    back.href = 'index.html#guide=' + guide.slug;
    back.querySelector('span').textContent = 'К подборке';
    return;
  }
  const filters = new URLSearchParams();
  for (const key of ['age', 'category', 'min', 'max', 'trial', 'sort', 'q']) {
    if (query.get(key)) filters.set(key, query.get(key));
  }
  filters.set('focus', o.slug);
  back.href = 'catalog.html#' + filters;
}

function addReview(review) {
  const card = el('article', null, 'panel review');
  const header = el('div', null, 'review-header');
  const avatar = el('span', review.author[0], 'avatar');
  avatar.setAttribute('aria-hidden', 'true');
  const stars = el('span', '★'.repeat(review.score) + '☆'.repeat(5 - review.score), 'stars');
  stars.setAttribute('role', 'img');
  stars.setAttribute('aria-label', review.score + ' из 5');
  header.append(avatar, el('strong', review.author), stars);
  card.append(header, el('p', review.text));
  $('comments').append(card);
}

function addAlternative(o) {
  const link = el('a', null, 'alternative');
  link.href = organizationLink(o, { category: o.category });
  const image = organizationPhoto(o);
  image.loading = 'lazy';
  const text = el('div');
  text.append(el('h3', o.name), el('p', ages(o) + ' · ' + o.district), el('strong', price(o)));
  link.append(image, text);
  $('alternatives').append(link);
}

function renderOrganization(o) {
  const category = cats.find((cat) => cat.slug === o.category);
  document.title = o.name + ' — ' + category.name + ' в Йошкар-Оле · АктивКидс';
  setupReturnLink(o);
  $('photo').append(organizationPhoto(o));
  $('category-link').textContent = category.name;
  $('category-link').href = 'catalog.html#category=' + o.category;
  $('org-title').textContent = o.name;
  $('focus').textContent = o.focus;
  $('age-range').textContent = ages(o);
  $('district').textContent = o.district;
  $('monthly').textContent = price(o);
  $('trial').textContent = o.freeTrial ? 'Пробное занятие бесплатно' : 'Бесплатного пробного занятия нет';
  $('trial').classList.toggle('available', o.freeTrial);

  $('description').textContent = o.description;
  $('program').textContent = o.program;
  $('skills').textContent = o.skills;
  for (const item of o.included) $('included').append(el('li', item));

  const split = o.schedule.lastIndexOf(', ');
  $('days').textContent = o.schedule.slice(0, split);
  $('hours').textContent = o.schedule.slice(split + 2);
  if (o.scheduleNote) {
    $('group-note').textContent = o.scheduleNote;
    $('group-note').hidden = false;
  }
  $('level').textContent = o.level;
  $('group-size').textContent = 'В группе до ' + o.groupSize + ' детей.';
  $('area').textContent = site.city + ' · ' + o.district;
  $('address').textContent = o.address;
  $('bring').textContent = o.firstVisit;

  $('score').textContent = rating(o);
  $('review-count').textContent = o.reviews.length + ' отзыва';
  $('average').textContent = rating(o) + ' из 5';
  o.reviews.forEach(addReview);

  const related = orgs.filter((other) => other.category === o.category && other.slug !== o.slug);
  related.slice(0, 3).forEach(addAlternative);
  document.querySelector('.related').hidden = !related.length;
  $('details').hidden = false;
}

if (organization) renderOrganization(organization);
else $('missing').hidden = false;

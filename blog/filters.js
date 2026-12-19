(() => {
  const form = document.querySelector('.blog-filters');
  const articles = Array.from(document.querySelectorAll('[data-article]'));
  const unfiltered = document.querySelectorAll('[data-unfiltered]');
  const count = document.querySelector('[data-result-count]');
  const heading = document.querySelector('#articles-title');
  const defaultHeading = heading.textContent;
  const empty = document.querySelector('.blog-empty');
  const age = form.elements.namedItem('age');
  const topic = form.elements.namedItem('topic');
  const plural = new Intl.PluralRules('ru');
  const labels = { one: 'статья', few: 'статьи', many: 'статей', other: 'статей' };

  function render() {
    const selectedTopic = topic?.value || '';
    const active = Boolean(selectedTopic || age.value);
    let total = 0;
    for (const article of articles) {
      const { topic, minAge, maxAge } = article.dataset;
      const matchesTopic = !selectedTopic || selectedTopic === topic;
      const matchesAge = !age.value || (+age.value >= +minAge && +age.value <= +maxAge);
      article.hidden = !(matchesTopic && matchesAge);
      if (!article.hidden) total++;
    }
    for (const section of unfiltered) section.hidden = active;
    form.querySelector('button[type="reset"]').disabled = !active;
    heading.textContent = active && topic ? 'Результаты' : defaultHeading;
    count.textContent = total + ' ' + labels[plural.select(total)];
    empty.hidden = total > 0;
  }

  function applyFragment() {
    const params = new URLSearchParams(location.hash.slice(1));
    for (const select of [age, topic].filter(Boolean)) {
      select.value = params.get(select.name) || '';
      if (select.selectedIndex === -1) select.value = '';
    }
    render();
  }

  function save() {
    const params = new URLSearchParams();
    if (topic?.value) params.set('topic', topic.value);
    if (age.value) params.set('age', age.value);
    const base = location.href.split('#')[0];
    history.replaceState(null, '', params.size ? base + '#' + params : base);
    render();
  }

  form.addEventListener('change', save);
  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('reset', (event) => {
    event.preventDefault();
    if (topic) topic.value = '';
    age.value = '';
    save();
    (topic || age).focus();
  });
  empty.querySelector('button').addEventListener('click', () => form.reset());
  window.addEventListener('hashchange', applyFragment);
  applyFragment();
  form.hidden = false;
})();

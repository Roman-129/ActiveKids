import { ageLabel, categoryBySlug, guidePath, guides, matchesAge, organizations, price, sectionPath, topicFilterPath, topicPath } from '../../lib/content';
import type { Guide } from '../../lib/content';
import { ArticleSchema, Breadcrumbs, pageMetadata } from '../../lib/seo';
import { pagePath } from '../../lib/site-paths';
import { Picture } from '../components/Picture';

const coverSizes = '(max-width: 340px) 100vw, 340px';

export function GuideLink({ guide }: { guide: Guide }) {
  const details = [categoryBySlug(guide.topic)?.name, ageLabel(guide.minAge, guide.maxAge)].filter(Boolean).join(' · ');
  return <a className="blog-card-link" href={pagePath(guidePath(guide))}>
    <Picture source={guide.cover} alt={guide.coverAlt} sizes={coverSizes} />
    <div className="blog-card-content">
      {details && <p className="blog-kicker">{details}</p>}
      <h3>{guide.cardTitle}</h3><p>{guide.excerpt}</p><span className="blog-read" aria-hidden="true">Читать →</span>
    </div>
  </a>;
}

export const guideCards = (items: Guide[]) => items.map((guide) => ({
  slug: guide.slug, topic: guide.topic, minAge: guide.minAge, maxAge: guide.maxAge, link: <GuideLink guide={guide} />,
}));

export function articleMetadata(guide: Guide) {
  return pageMetadata({ path: guidePath(guide), title: `${guide.title} · АктивКидс`, description: guide.excerpt,
    article: true, photo: guide.cover, photoAlt: guide.coverAlt, publishedAt: guide.publishedAt, updatedAt: guide.updatedAt });
}

export function GuideArticle({ guide }: { guide: Guide }) {
  const category = categoryBySlug(guide.topic);
  const ages = ageLabel(guide.minAge, guide.maxAge);
  const score = (item: Guide) => (guide.topic && item.topic === guide.topic ? 20 : 0) +
    (guide.minAge != null && guide.maxAge != null ? Number(matchesAge(item, guide.minAge)) + Number(matchesAge(item, guide.maxAge)) : 0);
  const related = guides.filter((item) => item.slug !== guide.slug).sort((a, b) => score(b) - score(a)).slice(0, 2);
  const sections = guide.members.flatMap((id) => organizations.filter((organization) => organization.slug === id));
  const trail = [{ name: 'Блог', path: '/blog' }, ...(category ? [{ name: category.name, path: topicPath(category.slug),
    href: topicFilterPath(category.slug) }] : []), { name: guide.title, path: guidePath(guide) }];
  const back = <a className="blog-back" href={pagePath('/blog')}><span aria-hidden="true">←</span> Весь блог</a>;
  return <>
    <Breadcrumbs items={trail} /><ArticleSchema guide={guide} />
    <article className="blog-article">
      <header className="article-hero"><div>
        {(category || ages) && <p className="blog-kicker">
          {category && <a href={pagePath(topicFilterPath(category.slug))}>{category.name}</a>}{category && ages ? ' · ' : ''}{ages}
        </p>}
        <h1>{guide.title}</h1><p className="article-excerpt">{guide.excerpt}</p>
        {guide.publishedAt && <p><time dateTime={guide.updatedAt || guide.publishedAt}>
          {new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(guide.updatedAt || guide.publishedAt))}
        </time></p>}
        {back}
      </div><Picture source={guide.cover} alt={guide.coverAlt} sizes={coverSizes} priority /></header>
      {guide.demo && <p className="blog-demo">Демонстрационная подборка. Секции, цены и расписание приведены для примера.</p>}
      <div className="article-layout"><div className="article-body">
        <section className="article-answer"><h2>Коротко</h2><p>{guide.intro}</p></section>
        <section><h2>Что выбрать</h2><p>{guide.text}</p></section>
        <section><h2>{guide.question}</h2><p>{guide.answer}</p></section>
        <section><h2>Перед первым занятием</h2><p>{guide.tip}</p></section>
      </div>
        {!!sections.length && <aside className="article-aside" aria-labelledby="mentioned"><h2 id="mentioned">Секции в подборке</h2><ul>
          {sections.map((section) => <li key={section.slug}><a href={`${pagePath(sectionPath(section.slug))}?guide=${encodeURIComponent(guide.slug)}`}>
            <strong>{section.name}</strong><span>{ageLabel(section.minAge, section.maxAge)} · {section.district}</span>
            <span>{price(section.monthlyPriceRub)} · {section.schedule}</span>
          </a></li>)}
        </ul></aside>}
      </div>
    </article>
    {!!related.length && <section className="blog-section related" aria-labelledby="related-title"><h2 id="related-title">Читайте также</h2><div className="blog-grid">
      {related.map((item) => <article className="blog-card" key={item.slug}><GuideLink guide={item} /></article>)}
    </div></section>}
    <div className="article-end">{back}</div>
  </>;
}
